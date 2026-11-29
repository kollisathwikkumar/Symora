'use client';

import { motion } from 'framer-motion';

export interface HowItWorksProps {
  title?: string;
  subtitle?: string;
  steps?: Array<[string, string, string]>;
}

const defaultSteps: Array<[string, string, string]> = [
  [
    '01',
    'Speak naturally',
    'Describe symptoms in ordinary conversational words with hands-free on-device voice recording without medical jargon.'
  ],
  [
    '02',
    'Local speech AI',
    'Audio is processed at 16kHz directly in your browser using the local SraVaani model—zero cloud latency, zero external data leakage.'
  ],
  [
    '03',
    'Calibrate severity',
    'Standardize subjective discomfort on an objective 1 to 10 scale, separating mild sensation from functional disruption.'
  ],
  [
    '04',
    'Ascending ledger',
    'Observations are permanently timestamped in UTC and recorded in chronological sequence to prevent retrospective memory distortion.'
  ],
  [
    '05',
    'Track longitudinal trends',
    'Aggregated 30-day moving averages and recovery curves pinpoint flare-up peaks and treatment efficacy over time.'
  ],
  [
    '06',
    'Doctor consultations',
    'Present an unassailable chronological summary during appointments so clinicians can evaluate hard telemetry instead of vague memory.'
  ],
];

export default function AlqemistHowItWorks({
  title = "How Symora works",
  subtitle = "From spoken words to structured clinical telemetry, each step is designed to eliminate recall bias and maintain patient privacy.",
  steps = defaultSteps,
}: HowItWorksProps) {
  return (
    <div className="mx-auto max-w-6xl px-6 py-16 sm:py-24 text-neutral-900 dark:text-white transition-colors duration-200">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="mb-14 max-w-2xl"
      >
        <span className="rounded-md border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-neutral-950 px-2.5 py-1 text-xs font-semibold tracking-wider text-neutral-700 dark:text-neutral-300 inline-block mb-3 shadow-xs">
          Clinical Methodology
        </span>
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-neutral-950 dark:text-white">
          {title}
        </h2>
        <p className="mt-3 text-neutral-600 dark:text-neutral-400 text-base sm:text-lg leading-relaxed font-medium">
          {subtitle}
        </p>
      </motion.div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {steps.map(([number, stepTitle, body], index) => (
          <motion.article
            key={number}
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{
              duration: 0.6,
              delay: index * 0.08,
              ease: [0.16, 1, 0.3, 1]
            }}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
            className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/90 p-6 shadow-sm hover:border-neutral-400 dark:hover:border-neutral-700 transition-colors duration-200 flex flex-col justify-between"
          >
            <div>
              <span className="rounded-md bg-neutral-900 dark:bg-white px-2.5 py-1 text-xs font-bold tracking-wider text-white dark:text-black inline-block">
                {number}
              </span>
              <h3 className="mt-5 text-xl font-bold text-neutral-950 dark:text-white tracking-tight">
                {stepTitle}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400 font-medium">
                {body}
              </p>
            </div>
          </motion.article>
        ))}
      </div>
    </div>
  );
}

export { AlqemistHowItWorks };
