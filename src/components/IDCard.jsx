"use client";
import Image from "next/image";
import { animate, motion, useAnimationFrame, useDragControls, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useEditMode } from "@/components/EditMode";
import { clampMotionValue, hangingBadgePhysics } from "@/lib/animations";
const RAD_TO_DEG = 57.2958;
const BASE_TILT_X = 2;
const BASE_TILT_Y = -7;
/** Distance in px from the pivot at the page top down to the badge's top-centre. */
const CARD_TOP = 128;
/** Heavy, slightly under-damped return so the badge settles like a real object. */
const RELEASE_SPRING = { type: "spring", stiffness: 110, damping: 15, mass: 1.1, restDelta: 0.4 };
function RoleLine({ text }) {
    const ref = useRef(null);
    useEffect(() => {
        const element = ref.current;
        if (!element) {
            return;
        }
        const fit = () => {
            element.style.fontSize = "";
            const computed = window.getComputedStyle(element);
            const fontSize = Number.parseFloat(computed.fontSize);
            const available = element.clientWidth;
            if (!Number.isFinite(fontSize) || !available) {
                return;
            }
            const context = document.createElement("canvas").getContext("2d");
            if (!context) {
                return;
            }
            context.font = `${computed.fontWeight} ${computed.fontSize} ${computed.fontFamily}`;
            const letterSpacing = Number.parseFloat(computed.letterSpacing);
            const spacing = Number.isFinite(letterSpacing) ? letterSpacing : 0;
            const widestWord = text
                .split(/\s+/)
                .reduce((widest, word) => Math.max(widest, context.measureText(word).width + spacing * word.length), 0);
            if (widestWord > available) {
                const scaled = Math.max(7, Math.floor((fontSize * available * 0.96) / widestWord));
                element.style.fontSize = `${scaled}px`;
            }
        };
        fit();
        window.addEventListener("resize", fit);
        return () => window.removeEventListener("resize", fit);
    }, [text]);
    return (<p ref={ref} className="font-mono uppercase leading-[1.6] tracking-[0.28em] text-black">
      {text}
    </p>);
}
function useFitNames(primaryText, secondaryText) {
    const blockRef = useRef(null);
    const primaryRef = useRef(null);
    const secondaryRef = useRef(null);
    useEffect(() => {
        const block = blockRef.current;
        if (!block) {
            return;
        }
        const fit = () => {
            const elements = [primaryRef.current, secondaryRef.current].filter(Boolean);
            if (!elements.length) {
                return;
            }
            elements.forEach((element) => {
                element.style.fontSize = "";
            });
            const lines = elements
                .map((element) => {
                    const base = Number.parseFloat(window.getComputedStyle(element).fontSize) || 0;
                    const natural = element.firstElementChild?.offsetWidth ?? 0;
                    const available = element.clientWidth;
                    const widthScale = natural && available ? Math.min(1, available / natural) : 1;
                    return { element, base, natural, widthScale };
                })
                .filter((line) => line.base && line.natural);
            if (!lines.length) {
                return;
            }
            const blockStyles = window.getComputedStyle(block);
            const availableHeight =
                block.clientHeight -
                (Number.parseFloat(blockStyles.paddingTop) || 0) -
                (Number.parseFloat(blockStyles.paddingBottom) || 0);
            const naturalHeight = lines.reduce((total, line) => {
                const lineStyles = window.getComputedStyle(line.element);
                const lineHeight = Number.parseFloat(lineStyles.lineHeight) || line.base * 0.72;
                const marginTop = Number.parseFloat(lineStyles.marginTop) || 0;
                return total + lineHeight * line.widthScale + marginTop;
            }, 0);
            const heightScale = naturalHeight > 0
                ? Math.min(1, Math.max(0.2, availableHeight / naturalHeight))
                : 1;
            lines.forEach((line) => {
                const scale = Math.max(0.2, Math.min(line.widthScale, heightScale));
                line.element.style.fontSize = `${(line.base * scale).toFixed(1)}px`;
            });
        };
        fit();
        const frame = window.requestAnimationFrame(fit);
        window.addEventListener("resize", fit);
        document.fonts?.ready.then(fit).catch(() => { });
        return () => {
            window.cancelAnimationFrame(frame);
            window.removeEventListener("resize", fit);
        };
    }, [primaryText, secondaryText]);
    return { blockRef, primaryRef, secondaryRef };
}
export default function IDCard({ profile }) {
    const { disableEditMode, disarmEditMode, enableEditMode, isEditMode, isUnlockArmed, requestUnlock } = useEditMode();
    const cardRef = useRef(null);
    const draggingRef = useRef(false);
    const dragControls = useDragControls();
    const ignoreClickRef = useRef(false);
    const settleControlsRef = useRef(null);
    const swingStateRef = useRef({
        angle: 0,
        velocity: 0,
    });
    const [isFlipped, setIsFlipped] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const serialNumber = profile.idCard.serialNumber.trim();
    const primaryName = profile.idCard.primaryName.trim();
    const secondaryName = profile.idCard.secondaryName.trim();
    const { blockRef: nameBlockRef, primaryRef: primaryNameRef, secondaryRef: secondaryNameRef } = useFitNames(primaryName, secondaryName);
    const roleLines = profile.idCard.frontRoleLines.map((line) => line.trim()).filter(Boolean);
    const backTitle = profile.idCard.backTitle.trim();
    const imageSrc = profile.profileImageSrc.trim();
    const isInlineImage = imageSrc.startsWith("data:");
    const backDescription = profile.idCard.backDescription.trim();
    const backFooter = profile.idCard.backFooter.trim();
    const pullY = useMotionValue(0);
    const pullX = useMotionValue(0);
    const swingDegrees = useMotionValue(0);
    const tiltX = useSpring(BASE_TILT_X, hangingBadgePhysics.tilt);
    const tiltY = useSpring(BASE_TILT_Y, hangingBadgePhysics.tilt);
    const strapLength = useTransform(() => Math.hypot(pullX.get(), CARD_TOP + pullY.get()));
    const strapAngle = useTransform(() => -Math.atan2(pullX.get(), CARD_TOP + pullY.get()) * RAD_TO_DEG);
    const strapTension = useTransform(() => clampMotionValue(1 - (strapLength.get() - CARD_TOP) * 0.0005, 0.86, 1));
    const clipRotate = useTransform(() => -strapAngle.get());
    const badgeRotateZ = useTransform(() => clampMotionValue(swingDegrees.get() + strapAngle.get() * 0.14, -hangingBadgePhysics.maxSwing, hangingBadgePhysics.maxSwing));
    const shadowX = useTransform(() => pullX.get() * 0.5 + tiltY.get() * 0.2);
    const shadowY = useTransform(() => pullY.get() * 0.22);
    const shadowScaleX = useTransform(() => 1 + Math.abs(pullX.get()) * 0.0011 + Math.max(0, pullY.get()) * 0.0003);
    const shadowScaleY = useTransform(() => 1 + Math.max(0, pullY.get()) * 0.00018);
    const shadowOpacity = useTransform(() => clampMotionValue(0.14 + (Math.abs(pullX.get()) + Math.max(0, pullY.get())) * 0.00055, 0.14, 0.3));
    const unlockSwitchOn = isEditMode || isUnlockArmed;
    const handleUnlockSwitch = () => {
        if (isEditMode) {
            void disableEditMode();
            return;
        }
        if (isUnlockArmed) {
            disarmEditMode();
            return;
        }
        requestUnlock();
    };
    const resetTilt = () => {
        tiltX.set(BASE_TILT_X);
        tiltY.set(BASE_TILT_Y);
    };
    const stopSettleAnimation = () => {
        const controls = settleControlsRef.current;
        if (Array.isArray(controls)) {
            controls.forEach((control) => control.stop());
        }
        else {
            controls?.stop();
        }
        settleControlsRef.current = null;
    };
    const impartSwing = (impulse) => {
        swingStateRef.current.velocity = clampMotionValue(swingStateRef.current.velocity + impulse * hangingBadgePhysics.swing.inertia, -2.9, 2.9);
    };
    useAnimationFrame((_, delta) => {
        if (draggingRef.current) {
            return;
        }
        const step = Math.min(delta / 1000, 0.032);
        const swingState = swingStateRef.current;
        const angularAcceleration = (-hangingBadgePhysics.swing.stiffness * swingState.angle -
            hangingBadgePhysics.swing.damping * swingState.velocity) /
            hangingBadgePhysics.swing.mass;
        swingState.velocity += angularAcceleration * step;
        swingState.angle += swingState.velocity * step;
        if (Math.abs(swingState.angle) < 0.00008 && Math.abs(swingState.velocity) < 0.00008) {
            swingState.angle = 0;
            swingState.velocity = 0;
        }
        swingDegrees.set(clampMotionValue(swingState.angle * RAD_TO_DEG, -hangingBadgePhysics.maxSwing, hangingBadgePhysics.maxSwing));
    });
    useEffect(() => {
        return () => {
            stopSettleAnimation();
        };
    }, []);
    return (<div className="relative mx-auto flex h-[40rem] w-full max-w-[20rem] origin-top items-start justify-center max-[380px]:scale-[0.92] sm:h-[42rem] sm:scale-100">
      <motion.div style={{
            x: shadowX,
            y: shadowY,
            scaleX: shadowScaleX,
            scaleY: shadowScaleY,
            opacity: shadowOpacity,
        }} className="pointer-events-none absolute bottom-2 left-1/2 h-10 w-48 -translate-x-1/2 rounded-full bg-black/22 blur-2xl"/>

      <motion.div className="relative h-full w-full [perspective:1800px]" style={{
            rotateX: tiltX,
            rotateY: tiltY,
            transformOrigin: "50% 0%",
        }}>
        {/* Lanyard: a single line from the pivot at the page top to the badge's top centre. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex justify-center">
          <motion.div style={{ height: strapLength, rotate: strapAngle, scaleX: strapTension }} className="relative w-6 origin-top">
            <div className="absolute inset-x-0 top-0 h-full rounded-b-[0.3rem] bg-[linear-gradient(90deg,#050505,#2e2e2e_18%,#111111_50%,#2e2e2e_82%,#050505)] shadow-[0_10px_20px_rgba(0,0,0,0.28)]"/>
            <div className="absolute inset-y-0 left-[3px] w-px bg-white/12"/>
            <div className="absolute inset-y-0 right-[3px] w-px bg-white/12"/>
            <div className="absolute inset-x-0 top-0 h-8 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.06)_0_2px,transparent_2px_5px)]"/>
            <div className="absolute inset-x-[1px] bottom-0 h-3 rounded-[2px] bg-[linear-gradient(180deg,#4a4a4a,#0d0d0d)] shadow-[0_2px_4px_rgba(0,0,0,0.4)]"/>

            {/* Swivel clip: rides at the end of the strap, counter-rotated so it hangs upright. */}
            <motion.div style={{ rotate: clipRotate }} className="absolute left-1/2 top-full z-10 flex w-12 origin-top -translate-x-1/2 flex-col items-center">
              <div className="h-[0.55rem] w-4 rounded-full border border-black/50 bg-[linear-gradient(180deg,#c8c8c8,#5f5f5f)] shadow-[0_1px_2px_rgba(0,0,0,0.4)]"/>
              <div className="-mt-px h-2 w-3 rounded-[2px] bg-[linear-gradient(180deg,#e6e6e6,#7c7c7c)] shadow-[0_1px_2px_rgba(0,0,0,0.35)]"/>
              <div className="relative -mt-px h-6 w-9 rounded-[0.35rem] border border-black/45 bg-[linear-gradient(180deg,#f4f4f4_0%,#bdbdbd_38%,#808080_72%,#4a4a4a_100%)] shadow-[0_6px_14px_rgba(0,0,0,0.35)]">
                <div className="absolute inset-x-1.5 top-1/2 h-px -translate-y-1/2 bg-black/45"/>
                <div className="absolute inset-x-2 top-[68%] h-px -translate-y-1/2 bg-white/45"/>
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Badge hangs from that point and is dragged in any direction. */}
        <div className="absolute inset-x-0 top-[8rem] z-30 flex justify-center">
          <motion.div drag dragListener={false} dragControls={dragControls} dragConstraints={{ left: -110, right: 110, top: 0, bottom: hangingBadgePhysics.dragLimit }} dragElastic={0.16} dragMomentum={false} style={{ x: pullX, y: pullY }} onPointerDown={(event) => {
            if (event.target instanceof Element && event.target.closest("a, button")) {
                return;
            }
            dragControls.start(event);
        }} onHoverStart={() => {
            setIsHovered(true);
            impartSwing(swingStateRef.current.velocity === 0 ? -0.5 : -0.2);
        }} onHoverEnd={() => {
            setIsHovered(false);
            resetTilt();
        }} onPointerMove={(event) => {
            const bounds = cardRef.current?.getBoundingClientRect();
            if (!bounds) {
                return;
            }
            const offsetX = (event.clientX - bounds.left) / bounds.width - 0.5;
            const offsetY = (event.clientY - bounds.top) / bounds.height - 0.5;
            const normalizedX = clampMotionValue(offsetX * 2, -1, 1);
            const normalizedY = clampMotionValue(offsetY * 2, -1, 1);
            tiltY.set(BASE_TILT_Y + normalizedX * 7);
            tiltX.set(BASE_TILT_X + normalizedY * -6);
            if (isHovered && !draggingRef.current) {
                swingStateRef.current.velocity = clampMotionValue(swingStateRef.current.velocity + normalizedX * 0.006, -2.9, 2.9);
            }
        }} onClick={(event) => {
            if (event.target instanceof Element && event.target.closest("a, button")) {
                return;
            }
            if (ignoreClickRef.current) {
                return;
            }
            setIsFlipped((current) => !current);
        }} onDragStart={() => {
            draggingRef.current = true;
            stopSettleAnimation();
        }} onDragEnd={(_, info) => {
            draggingRef.current = false;
            ignoreClickRef.current = Math.hypot(info.offset.x, info.offset.y) > 10;
            window.setTimeout(() => {
                ignoreClickRef.current = false;
            }, 180);
            settleControlsRef.current = [
                animate(pullX, 0, {
                    ...RELEASE_SPRING,
                    velocity: clampMotionValue(info.velocity.x, -900, 900),
                }),
                animate(pullY, 0, {
                    ...RELEASE_SPRING,
                    velocity: clampMotionValue(info.velocity.y, -700, 900),
                }),
            ];
            // The strap yanks the top of the card back, so the body lags in the
            // opposite direction. Combine that with the fling speed to seed a
            // natural pendulum swing instead of a dead snap back to centre.
            const strapRadians = Math.atan2(-pullX.get(), CARD_TOP + pullY.get());
            const pullImpulse = clampMotionValue(strapRadians * 2.4, -1.3, 1.3);
            const flingImpulse = clampMotionValue(-info.velocity.x * 0.0012, -1.6, 1.6);
            swingStateRef.current.velocity = clampMotionValue(pullImpulse + flingImpulse, -1.8, 1.8);
            resetTilt();
            if (info.offset.y > hangingBadgePhysics.unlockThreshold && isUnlockArmed) {
                enableEditMode();
            }
        }} className="relative w-[17rem] cursor-grab touch-none select-none active:cursor-grabbing sm:w-[17.8rem]">
          <motion.div style={{ rotateZ: badgeRotateZ, transformOrigin: "50% 1rem" }} className="w-full pt-6">
          <div ref={cardRef} className="relative w-full [transform-style:preserve-3d]">
            <motion.div animate={{ rotateY: isFlipped ? 180 : 0 }} transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }} className="relative h-[29rem] w-full rounded-[1.45rem] [transform-style:preserve-3d] sm:h-[30rem]">
              <div className={`absolute inset-0 overflow-hidden rounded-[1.45rem] border border-black/10 bg-[linear-gradient(180deg,#f3f3f3_0%,#ececec_46%,#d9d9d9_100%)] text-[#141414] shadow-[0_34px_70px_rgba(0,0,0,0.22)] [backface-visibility:hidden] ${isFlipped ? "pointer-events-none" : ""}`}>
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.96),transparent_48%)]"/>
                <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.48),transparent_36%,rgba(0,0,0,0.06)_78%,rgba(255,255,255,0.18))]"/>
                <div className="absolute left-1/2 top-0 h-[2rem] w-[2px] -translate-x-1/2 bg-[linear-gradient(180deg,rgba(9,9,9,0.72),rgba(9,9,9,0.08))]"/>
                <div className="absolute left-[3.6rem] top-[3.2rem] h-28 w-px rotate-[38deg] bg-black/38"/>
                <div className="absolute left-[12.4rem] top-[3.4rem] h-20 w-px rotate-[38deg] bg-black/32"/>
                <div className="absolute left-[13.2rem] top-[3.9rem] h-20 w-px rotate-[38deg] bg-black/32"/>

                <div className="relative h-full">
                  <div ref={nameBlockRef} className="absolute inset-x-0 top-0 z-10 flex h-[26%] flex-col justify-end px-4 pb-1 pt-8">
                    {primaryName ? (<p ref={primaryNameRef} className="whitespace-nowrap text-left text-[4.45rem] leading-[0.72] tracking-[-0.08em] text-black/82 sm:text-[4.8rem]" style={{ fontFamily: '"Segoe Script", "Brush Script MT", cursive' }}>
                        <span className="inline-block">{primaryName}</span>
                      </p>) : null}
                    {secondaryName ? (<p ref={secondaryNameRef} className="mt-3 whitespace-nowrap text-left text-[4.8rem] leading-[0.72] tracking-[-0.08em] text-black/78 sm:text-[5rem]" style={{ fontFamily: '"Segoe Script", "Brush Script MT", cursive' }}>
                        <span className="inline-block">{secondaryName}</span>
                      </p>) : null}
                  </div>

                  {imageSrc ? (<div className="absolute bottom-0 left-0 z-0 h-[74%] w-[68%] overflow-hidden rounded-br-[2rem]">
                      <Image src={imageSrc} alt={profile.profileImageAlt} fill priority sizes="(max-width: 640px) 280px, 320px" unoptimized={isInlineImage} draggable={false} className="object-cover object-left-top grayscale contrast-125 brightness-[0.92]"/>
                      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.02)_0%,rgba(255,255,255,0)_22%,rgba(240,240,240,0.04)_36%,rgba(235,235,235,0.22)_100%)]"/>
                      <div className="absolute inset-y-0 right-0 w-14 bg-[linear-gradient(90deg,transparent,rgba(236,236,236,0.84))]"/>
                      {serialNumber ? (<p className="absolute left-3 top-3 z-10 rounded-full border border-black/10 bg-white/90 px-2.5 py-1 font-mono text-[0.78rem] font-semibold tracking-[0.22em] text-black shadow-[0_2px_10px_rgba(0,0,0,0.2)] backdrop-blur-sm"># {serialNumber}</p>) : null}
                    </div>) : null}

                  {!imageSrc && serialNumber ? (<p className="absolute left-6 top-[28%] z-10 font-mono text-[0.8rem] tracking-[0.26em] text-black"># {serialNumber}</p>) : null}

                  {roleLines.length ? (<div className="absolute bottom-5 right-6 z-10 flex justify-end">
                      <div className="w-[6.6rem] pr-1 text-right">
                        <div className="space-y-3">
                          {roleLines.map((line) => (<RoleLine key={line} text={line}/>))}
                        </div>
                      </div>
                    </div>) : null}
                </div>
              </div>

              <div className={`absolute inset-0 overflow-hidden rounded-[1.45rem] border border-black/10 bg-[linear-gradient(180deg,#f5f5f5_0%,#ececec_100%)] px-6 py-5 text-[#141414] shadow-[0_34px_70px_rgba(0,0,0,0.22)] [backface-visibility:hidden] [transform:rotateY(180deg)] ${isFlipped ? "" : "pointer-events-none"}`}>
                <div className="absolute inset-0 bg-[linear-gradient(145deg,rgba(255,255,255,0.68),transparent_38%,rgba(0,0,0,0.04)_100%)]"/>
                <div className="absolute left-1/2 top-0 h-[4.9rem] w-[2px] -translate-x-1/2 bg-[linear-gradient(180deg,rgba(9,9,9,0.72),rgba(9,9,9,0.08))]"/>
                <div className="relative flex h-full flex-col">
                  <div className="flex items-start justify-between">
                    <div>
                      {backTitle ? (<p className="font-mono text-[0.72rem] uppercase tracking-[0.3em] text-black/46">{backTitle}</p>) : null}
                      {profile.name.trim() ? (<h3 className="mt-3 text-[2.1rem] font-semibold tracking-[-0.06em] text-black/82">{profile.name}</h3>) : null}
                    </div>
                    <div className="flex flex-col items-end gap-3">
                      {serialNumber ? (<div className="font-mono text-[0.8rem] tracking-[0.26em] text-black/52">#{serialNumber}</div>) : null}
                      <button type="button" role="switch" aria-checked={unlockSwitchOn} aria-label="Toggle editor" onPointerDownCapture={(event) => event.stopPropagation()} onClick={(event) => {
                event.stopPropagation();
                handleUnlockSwitch();
            }} className={`relative z-10 h-6 w-10 shrink-0 cursor-pointer rounded-full border transition-colors ${unlockSwitchOn
                    ? "border-black/40 bg-black/80"
                    : "border-black/20 bg-black/15 hover:bg-black/20"}`}>
                        <span className={`absolute left-1 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.35)] transition-transform duration-200 ${unlockSwitchOn ? "translate-x-4" : "translate-x-0"}`}/>
                      </button>
                    </div>
                  </div>

                  <div className="mt-8 space-y-3">
                    {profile.socialLinks.map((link) => (<a key={`${link.label}-${link.href}`} href={link.href} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()} className="flex items-center justify-between rounded-[1.1rem] border border-black/10 bg-white/50 px-4 py-3 transition hover:border-black/20 hover:bg-white/72">
                        <div>
                          <p className="text-sm font-semibold text-black/84">{link.label}</p>
                          <p className="mt-1 font-mono text-[0.68rem] uppercase tracking-[0.22em] text-black/48">
                            {link.handle}
                          </p>
                        </div>
                        <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-black/54">Open</span>
                      </a>))}
                  </div>

                  {backDescription ? (<div className="mt-8 rounded-[1.2rem] border border-black/10 bg-white/44 px-4 py-4">
                      <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-black/44">Unlock gesture</p>
                      <p className="mt-3 text-sm leading-6 text-black/66">{backDescription}</p>
                    </div>) : null}

                  {backFooter ? (<div className="mt-auto border-t border-black/10 pt-4 font-mono text-[0.72rem] uppercase tracking-[0.24em] text-black/42">
                      {backFooter}
                    </div>) : null}
                </div>
              </div>
            </motion.div>
          </div>
          </motion.div>
          </motion.div>
        </div>
      </motion.div>
    </div>);
}
