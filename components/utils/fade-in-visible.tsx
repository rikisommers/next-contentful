import type { ReactNode } from "react";
import { motion } from "../../utils/motion";

interface FadeInWhenVisibleProps {
  children?: ReactNode;
  enabled?: boolean;
}

export default function FadeInWhenVisible({ children, enabled = true }: FadeInWhenVisibleProps) {
  return (
    <motion.div
      className="relative w-full h-full"
      initial={enabled ? "hidden" : "visible"}
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.3, delay: 0.2 }}
      variants={{
        visible: { opacity: 1 },
        hidden: { opacity: 1 }
      }}
      style={{
        backgroundColor: 'var(--accent-sec)',
        position: 'relative',
        zIndex: 1
      }}
    >
      {children}
    </motion.div>
  );
}