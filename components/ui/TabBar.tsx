"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { BarbellIcon, GearIcon, PlusIcon, UsersThreeIcon, WarningOctagonIcon } from "@phosphor-icons/react";
import {
  activeTab,
  clampDropletDeform,
  dropletDeform,
  hitTestNavStrip,
  navHrefForSlot,
  navKeyForSlot,
  navPillOffsetForTab,
  type NavStripMetrics,
  type NavStripRect,
  type TabKey,
} from "@/lib/nav";

/** `slot` is the tab's place from the left, not counting the check-in button. */
const LEFT = [
  { key: "workouts", href: "/workouts", label: "Workouts", Icon: BarbellIcon, slot: 0 },
  { key: "friends", href: "/friends", label: "Friends", Icon: UsersThreeIcon, slot: 1 },
] as const;

const RIGHT = [
  { key: "wall", href: "/wall", label: "Wall", Icon: WarningOctagonIcon, slot: 2 },
  { key: "settings", href: "/settings", label: "Settings", Icon: GearIcon, slot: 3 },
] as const;

type Tab = (typeof LEFT)[number] | (typeof RIGHT)[number];

const DRAG_PX = 8;
const PRESS_SCALE = 1.06;
const LIFT_PX = -1.5;

type Spring = { x: number; v: number };

function stepSpring(spring: Spring, target: number, dt: number, stiffness: number, damping: number) {
  const accel = -stiffness * (spring.x - target) - damping * spring.v;
  spring.v += accel * dt;
  spring.x += spring.v * dt;
}

function settled(spring: Spring, target: number, pos = 0.35, vel = 8) {
  return Math.abs(spring.x - target) < pos && Math.abs(spring.v) < vel;
}

function slotOf(tab: TabKey | null): number | null {
  if (tab === "workouts") return 0;
  if (tab === "friends") return 1;
  if (tab === "wall") return 2;
  if (tab === "settings") return 3;
  return null;
}

type GlassLayout = {
  rect: NavStripRect;
  metrics: NavStripMetrics;
  offsets: number[];
};

function measureGlass(el: HTMLElement): GlassLayout {
  const box = el.getBoundingClientRect();
  const tabs = [...el.querySelectorAll<HTMLElement>(".nav-tab")].map((tab) => tab.getBoundingClientRect());
  const first = tabs[0];
  const second = tabs[1];
  const third = tabs[2];
  const tabWidth = first?.width ?? 0;
  return {
    rect: { left: box.left, width: box.width },
    metrics: {
      paddingX: first ? first.left - box.left : 0,
      tabWidth,
      plusColumn: second && third ? Math.max(0, third.left - second.right) : 0,
    },
    offsets: tabs.map((tab) => tab.left - (first?.left ?? 0)),
  };
}

function paintPill(
  pill: HTMLElement,
  x: number,
  y: number,
  scaleX: number,
  scaleY: number,
) {
  pill.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scaleX}, ${scaleY})`;
}

/**
 * A glass bar that floats over the page: two tabs, the check-in button in the middle, two tabs.
 * It lives in the root layout so it stays mounted between pages, which lets the pill slide.
 */
export default function TabBar() {
  const pathname = usePathname();
  const router = useRouter();
  const current = activeTab(pathname);

  // The tapped item lights up at once. The page itself may still be loading.
  const [tapped, setTapped] = useState<TabKey | null>(null);
  const [preview, setPreview] = useState<TabKey | null>(null);
  const [scrubbing, setScrubbing] = useState(false);
  const [driven, setDriven] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setTapped(null);
    setPreview(null);
  }

  const glassRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const currentRef = useRef(current);
  const layoutRef = useRef<GlassLayout | null>(null);
  const reduceMotion = useRef(false);
  const suppressClick = useRef(false);
  const suppressTimer = useRef(0);
  const frame = useRef(0);
  const placed = useRef(false);
  const tickRef = useRef<(now: number, last: number) => void>(() => {});
  const endDragRef = useRef<(navigate: boolean) => void>(() => {});
  const syncLayoutRef = useRef<() => void>(() => {});
  const restOnRef = useRef<(tab: TabKey | null, lift?: boolean) => void>(() => {});
  const litTabRef = useRef<TabKey | null>(current);
  const pose = useRef({
    x: { x: 0, v: 0 } as Spring,
    scaleX: { x: 1, v: 0 } as Spring,
    scaleY: { x: 1, v: 0 } as Spring,
    lift: { x: 0, v: 0 } as Spring,
    targetX: 0,
    targetScaleX: 1,
    targetScaleY: 1,
    targetLift: 0,
    dragging: false,
    pressed: false,
  });
  const drag = useRef({
    pointerId: -1,
    startX: 0,
    lastX: 0,
    lastT: 0,
    velocity: 0,
    moved: false,
    index: 0,
  });

  const lit = preview ?? tapped ?? current;
  const showPill = lit !== "checkin" || scrubbing;
  const barVisible = current !== null;

  const clearSuppressClick = () => {
    if (suppressTimer.current) {
      window.clearTimeout(suppressTimer.current);
      suppressTimer.current = 0;
    }
    suppressClick.current = false;
  };

  const armSuppressClick = () => {
    suppressClick.current = true;
    if (suppressTimer.current) window.clearTimeout(suppressTimer.current);
    suppressTimer.current = window.setTimeout(() => {
      suppressClick.current = false;
      suppressTimer.current = 0;
    }, 0);
  };

  const readReduceMotion = () =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const stopLoop = () => {
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = 0;
  };

  const paint = useCallback(() => {
    const pill = pillRef.current;
    if (!pill) return;
    const p = pose.current;
    paintPill(pill, p.x.x, p.lift.x, p.scaleX.x, p.scaleY.x);
  }, []);

  const snapTo = useCallback(
    (x: number, scale = 1, lift = 0) => {
      const p = pose.current;
      p.x = { x, v: 0 };
      p.scaleX = { x: scale, v: 0 };
      p.scaleY = { x: scale, v: 0 };
      p.lift = { x: lift, v: 0 };
      p.targetX = x;
      p.targetScaleX = scale;
      p.targetScaleY = scale;
      p.targetLift = lift;
      paint();
    },
    [paint],
  );

  const tick = useCallback(
    (now: number, last: number) => {
      const p = pose.current;
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
      if (p.dragging) {
        drag.current.velocity *= 0.86;
        if (!reduceMotion.current) {
          const raw = dropletDeform(drag.current.velocity);
          const deform = clampDropletDeform(raw.scaleX, raw.scaleY);
          p.targetScaleX = deform.scaleX * PRESS_SCALE;
          p.targetScaleY = deform.scaleY * PRESS_SCALE;
        }
      } else {
        stepSpring(p.x, p.targetX, dt, 420, 41);
      }
      stepSpring(p.scaleX, p.targetScaleX, dt, 320, 24);
      stepSpring(p.scaleY, p.targetScaleY, dt, 320, 24);
      stepSpring(p.lift, p.targetLift, dt, 460, 36);
      paint();

      const moving =
        p.dragging ||
        !settled(p.x, p.targetX) ||
        !settled(p.scaleX, p.targetScaleX, 0.004, 0.08) ||
        !settled(p.scaleY, p.targetScaleY, 0.004, 0.08) ||
        !settled(p.lift, p.targetLift, 0.05, 1);

      if (moving) {
        frame.current = requestAnimationFrame((t) => tickRef.current(t, now));
      } else {
        p.x.x = p.targetX;
        p.x.v = 0;
        p.scaleX = { x: p.targetScaleX, v: 0 };
        p.scaleY = { x: p.targetScaleY, v: 0 };
        p.lift = { x: p.targetLift, v: 0 };
        paint();
        frame.current = 0;
      }
    },
    [paint],
  );

  const startLoop = useCallback(() => {
    if (reduceMotion.current) {
      const p = pose.current;
      snapTo(p.dragging ? p.x.x : p.targetX, p.dragging ? p.targetScaleX : 1, 0);
      return;
    }
    if (frame.current) return;
    frame.current = requestAnimationFrame((t) => tickRef.current(t, t));
  }, [snapTo]);

  const restOn = useCallback(
    (tab: TabKey | null, lift = false) => {
      const layout = layoutRef.current;
      const slot = slotOf(tab);
      if (!layout || slot === null) return;
      const x = layout.offsets[slot] ?? navPillOffsetForTab(slot, layout.metrics);
      const p = pose.current;
      p.targetX = x;
      p.targetScaleX = lift ? PRESS_SCALE : 1;
      p.targetScaleY = lift ? PRESS_SCALE : 1;
      p.targetLift = lift && !reduceMotion.current ? LIFT_PX : 0;
      if (reduceMotion.current) snapTo(x);
      else startLoop();
    },
    [snapTo, startLoop],
  );

  const syncLayout = useCallback(() => {
    const glass = glassRef.current;
    if (!glass) return;
    const layout = measureGlass(glass);
    layoutRef.current = layout;
    setDriven(true);
    const tab = preview ?? tapped ?? current;
    const slot = slotOf(tab);
    if (!placed.current && slot !== null) {
      snapTo(layout.offsets[slot] ?? navPillOffsetForTab(slot, layout.metrics));
      placed.current = true;
      return;
    }
    if (!pose.current.dragging) restOn(tab);
  }, [current, preview, restOn, snapTo, tapped]);

  useLayoutEffect(() => {
    currentRef.current = current;
    tickRef.current = tick;
    syncLayoutRef.current = syncLayout;
    restOnRef.current = restOn;
    litTabRef.current = lit;
    reduceMotion.current = readReduceMotion();
    syncLayout();
  });

  // Bind observers to the bar itself. Preview/tapped changes must not tear
  // these down, or a mid-scrub rAF loop would freeze when the thumb crosses a tab.
  useEffect(() => {
    if (!barVisible) return;
    const glass = glassRef.current;
    if (!glass) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => {
      reduceMotion.current = media.matches;
      if (media.matches) {
        stopLoop();
        restOnRef.current(litTabRef.current);
      }
    };
    const onResize = () => syncLayoutRef.current();
    media.addEventListener("change", onMotion);
    const observer = new ResizeObserver(onResize);
    observer.observe(glass);
    window.addEventListener("resize", onResize);
    return () => {
      media.removeEventListener("change", onMotion);
      observer.disconnect();
      window.removeEventListener("resize", onResize);
      stopLoop();
      if (suppressTimer.current) {
        window.clearTimeout(suppressTimer.current);
        suppressTimer.current = 0;
      }
    };
  }, [barVisible]);

  useEffect(() => {
    if (!scrubbing) restOn(tapped ?? current);
  }, [current, restOn, scrubbing, tapped]);

  const endDrag = (navigate: boolean) => {
    const glass = glassRef.current;
    const state = drag.current;
    if (glass && state.pointerId >= 0 && glass.hasPointerCapture(state.pointerId)) {
      glass.releasePointerCapture(state.pointerId);
    }
    const moved = state.moved;
    const index = state.index;
    drag.current = {
      pointerId: -1,
      startX: 0,
      lastX: 0,
      lastT: 0,
      velocity: 0,
      moved: false,
      index: 0,
    };
    pose.current.dragging = false;
    pose.current.pressed = false;
    setScrubbing(false);

    if (moved && navigate) {
      armSuppressClick();
      const key = navKeyForSlot(index);
      setPreview(null);
      setTapped(key);
      restOn(key);
      if (currentRef.current !== key) router.push(navHrefForSlot(index));
    } else if (!moved && navigate) {
      const key = navKeyForSlot(index);
      armSuppressClick();
      setPreview(null);
      setTapped(key);
      restOn(key);
      if (currentRef.current !== key) router.push(navHrefForSlot(index));
    } else {
      if (moved) armSuppressClick();
      setPreview(null);
      const tab = tapped ?? currentRef.current;
      if (slotOf(tab) !== null) restOn(tab);
      else {
        pose.current.targetScaleX = 1;
        pose.current.targetScaleY = 1;
        pose.current.targetLift = 0;
        if (reduceMotion.current) snapTo(pose.current.x.x);
        else startLoop();
      }
    }
  };

  useLayoutEffect(() => {
    endDragRef.current = endDrag;
  });

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    // Reset first so a stale scrub flag cannot swallow a later modifier or middle click.
    clearSuppressClick();
    if (event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if ((event.target as Element).closest(".nav-plus")) return;
    const glass = glassRef.current;
    if (!glass) return;
    layoutRef.current = measureGlass(glass);
    glass.setPointerCapture(event.pointerId);
    const layout = layoutRef.current;
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      lastX: event.clientX,
      lastT: event.timeStamp,
      velocity: 0,
      moved: false,
      index: layout
        ? hitTestNavStrip(event.clientX, layout.rect, layout.metrics).index
        : (slotOf(lit) ?? 0),
    };
    pose.current.pressed = true;
    if (!reduceMotion.current) {
      pose.current.targetScaleX = PRESS_SCALE;
      pose.current.targetScaleY = PRESS_SCALE;
      pose.current.targetLift = LIFT_PX;
      startLoop();
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (state.pointerId !== event.pointerId) return;
    const layout = layoutRef.current;
    if (!layout) return;

    const dx = event.clientX - state.startX;
    if (!state.moved && Math.abs(dx) < DRAG_PX) return;

    if (!state.moved) {
      state.moved = true;
      pose.current.dragging = true;
      setScrubbing(true);
    }

    const dt = Math.max(1, event.timeStamp - state.lastT);
    const instant = ((event.clientX - state.lastX) / dt) * 1000;
    state.velocity = state.velocity * 0.65 + instant * 0.35;
    state.lastX = event.clientX;
    state.lastT = event.timeStamp;

    const hit = hitTestNavStrip(event.clientX, layout.rect, layout.metrics);
    state.index = hit.index;
    setPreview(navKeyForSlot(hit.index));

    const raw = dropletDeform(state.velocity);
    const deform = reduceMotion.current
      ? { scaleX: 1, scaleY: 1 }
      : clampDropletDeform(raw.scaleX, raw.scaleY);
    const press = reduceMotion.current ? 1 : PRESS_SCALE;
    pose.current.x.x = hit.offset;
    pose.current.x.v = 0;
    pose.current.targetX = hit.offset;
    pose.current.targetScaleX = deform.scaleX * press;
    pose.current.targetScaleY = deform.scaleY * press;
    pose.current.targetLift = reduceMotion.current ? 0 : LIFT_PX;
    if (reduceMotion.current) {
      snapTo(hit.offset);
    } else {
      // Track the thumb on this frame; scale still springs toward the stretch.
      pose.current.scaleX.x = pose.current.scaleX.x * 0.35 + pose.current.targetScaleX * 0.65;
      pose.current.scaleY.x = pose.current.scaleY.x * 0.35 + pose.current.targetScaleY * 0.65;
      pose.current.lift.x = LIFT_PX;
      paint();
      startLoop();
    }
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current.pointerId !== event.pointerId) return;
    endDrag(true);
  };

  const onPointerCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current.pointerId !== event.pointerId) return;
    endDrag(false);
  };

  useEffect(() => {
    const onUp = (event: PointerEvent) => {
      if (drag.current.pointerId !== event.pointerId) return;
      endDragRef.current(true);
    };
    const onCancel = (event: PointerEvent) => {
      if (drag.current.pointerId !== event.pointerId) return;
      endDragRef.current(false);
    };
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    return () => {
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    };
  }, []);

  if (!current) return null;

  const renderTab = ({ key, href, label, Icon, slot }: Tab) => (
    <Link
      key={key}
      href={href}
      onNavigate={(event) => {
        if (suppressClick.current) {
          event.preventDefault();
          return;
        }
        setTapped(key);
      }}
      onClick={(event) => {
        if (!suppressClick.current) return;
        event.preventDefault();
        event.stopPropagation();
      }}
      aria-current={current === key ? "page" : undefined}
      data-lit={lit === key}
      data-slot={slot}
      draggable={false}
      className="nav-tab"
    >
      <span className="nav-icon" aria-hidden="true">
        <Icon size={23} weight="regular" />
        <Icon size={23} weight="fill" />
      </span>
      {label}
    </Link>
  );

  return (
    <nav aria-label="Main" className="nav-dock">
      <div
        ref={glassRef}
        className="nav-glass"
        data-driven={driven ? "true" : undefined}
        data-scrubbing={scrubbing ? "true" : undefined}
        data-show-pill={showPill ? "true" : undefined}
        onDragStart={(event) => event.preventDefault()}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onClickCapture={(event) => {
          if (!suppressClick.current) return;
          event.preventDefault();
          event.stopPropagation();
          clearSuppressClick();
        }}
      >
        {LEFT.map(renderTab)}
        <Link
          href="/checkin"
          onNavigate={() => setTapped("checkin")}
          aria-label="Check in"
          aria-current={current === "checkin" ? "page" : undefined}
          data-lit={lit === "checkin"}
          className="nav-plus"
        >
          <PlusIcon size={26} weight="bold" aria-hidden="true" />
        </Link>
        {RIGHT.map(renderTab)}
        <span ref={pillRef} className="nav-pill" aria-hidden="true" />
      </div>
    </nav>
  );
}
