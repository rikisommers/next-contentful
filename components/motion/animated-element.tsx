import React, { useEffect, useState } from "react";
import { motion, useInView } from "../../utils/motion";
import { easing } from "../../lib/tokens/motion";

const useViewportHeight = () => {
    const [height, setHeight] = useState(0);

    useEffect(() => {
        const updateHeight = () => setHeight(window.innerHeight);
        updateHeight();
        window.addEventListener('resize', updateHeight);
        return () => window.removeEventListener('resize', updateHeight);
    }, []);

    return height;
};

interface ElementAnimProps {
    delay: number;
    /** Fraction of the viewport height to shrink the bottom of the in-view margin by. */
    offset: number;
    children?: React.ReactNode;
}

const useInViewWithOffset = (ref: React.RefObject<HTMLDivElement | null>, offset: number) => {
    const viewportHeight = useViewportHeight();
    const margin = `0px 0px ${-viewportHeight * offset}px 0px` as const;
    return useInView(ref, { once: true, margin });
};

const ElementAnimPosUp = ({ delay, offset, children }: ElementAnimProps) => {
    const ref = React.useRef<HTMLDivElement>(null);
    const isInView = useInViewWithOffset(ref, offset);

    return (
        <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 100 }}
            animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 100 }}
            transition={{
                delay: delay,
                ease: easing.outCubic,
                duration: 1.2,
            }}
        >
            {children}
        </motion.div>
    );
};

const ElementAnimFadeIn = ({ delay, offset, children }: ElementAnimProps) => {
    const ref = React.useRef<HTMLDivElement>(null);
    const isInView = useInViewWithOffset(ref, offset);

    return (
        <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 10 }}
            animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={{
                delay: delay,
                ease: easing.outCubic,
                duration: 1.2,
            }}
        >
            {children}
        </motion.div>
    );
};

const ElementAnimFadeInLeft = ({ delay, offset, children }: ElementAnimProps) => {
    const ref = React.useRef<HTMLDivElement>(null);
    const isInView = useInViewWithOffset(ref, offset);

    return (
        <motion.div
            ref={ref}
            initial={{ opacity: 0, x: 15 }}
            animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: 10 }}
            transition={{
                delay: delay,
                ease: easing.outCubic,
                duration: 1.2,
            }}
        >
            {children}
        </motion.div>
    );
};


const AnimElOrder = {
    1: "100ms",
    2: "200ms",
    3: "300ms",
    4: "400ms",
    5: "500ms",
} as const;

const AnimStyleEl = {
    POSUP: "pos-up",
    FADEIN: "fade-in",
    FADEINLEFT: "fade-in-left",
} as const;

type AnimStyleElValue = (typeof AnimStyleEl)[keyof typeof AnimStyleEl];

interface AnimatedElementProps {
    type?: AnimStyleElValue;
    children?: React.ReactNode;
    /** Delay in seconds. */
    delay?: number;
    /** Fraction of the viewport height the element must be inside before it animates. */
    offset?: number;
}

const AnimatedElement = ({
    type = AnimStyleEl.POSUP,
    children,
    delay = 0.1,
    offset = 0.1
}: AnimatedElementProps) => {
    switch (type) {
        case AnimStyleEl.POSUP:
            return <ElementAnimPosUp delay={delay} offset={offset}>{children}</ElementAnimPosUp>;
        case AnimStyleEl.FADEINLEFT:
            return <ElementAnimFadeInLeft delay={delay} offset={offset}>{children}</ElementAnimFadeInLeft>;
        case AnimStyleEl.FADEIN:
        default:
            return <ElementAnimFadeIn delay={delay} offset={offset}>{children}</ElementAnimFadeIn>;
    }
};

export default AnimatedElement;
export { AnimStyleEl, AnimElOrder };
