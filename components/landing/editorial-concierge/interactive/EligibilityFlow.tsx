'use client';

import React, { useState } from 'react';
import { EditorialHeading } from '../typography/EditorialHeading';
import { ConciergeLabel } from '../typography/ConciergeLabel';
import { Check, X, ShieldCheck, AlertCircle } from '@/lib/icons';
import { useLanguage } from '@/hooks/useLanguage';
import { Button } from '@/components/ui/button';

export function EligibilityFlow() {
  const { t } = useLanguage();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [isComplete, setIsComplete] = useState(false);

  const steps = [
    {
      id: 'age',
      q: t('landing.eligibility.steps.age.q'),
      desc: t('landing.eligibility.steps.age.desc'),
    },
    {
      id: 'id',
      q: t('landing.eligibility.steps.id.q'),
      desc: t('landing.eligibility.steps.id.desc'),
    },
    {
      id: 'intent',
      q: t('landing.eligibility.steps.intent.q'),
      desc: t('landing.eligibility.steps.intent.desc'),
    },
  ];

  const handleAnswer = (val: boolean) => {
    setAnswers({ ...answers, [steps[step].id]: val });
    if (step < steps.length - 1) {
      setStep(step + 1);
    } else {
      setIsComplete(true);
    }
  };

  const reset = () => {
    setStep(0);
    setAnswers({});
    setIsComplete(false);
  };

  return (
    <div className="w-full min-h-[320px] flex flex-col items-center justify-center px-4 sm:px-6">
      {/* CSS enter animations (was framer-motion); keyed so each step re-runs its entrance. */}
      {!isComplete ? (
          <div
            key={step}
            className={`text-center w-full max-w-xs mx-auto ${step > 0 ? 'animate-in fade-in slide-in-from-right-5 duration-300 ease-out' : ''}`}
          >
            {/* Step indicator */}
            <div className="flex justify-center gap-2 mb-8">
              {steps.map((_, i) => (
                <div 
                  key={i}
                  className={`
                    h-1 rounded-full transition-all duration-500
                    ${i === step ? 'w-8 bg-brand' : i < step ? 'w-2 bg-brand/60' : 'w-2 bg-muted'}
                  `}
                />
              ))}
            </div>

            {/* Step number */}
            <div className="w-14 h-14 rounded-2xl bg-bg-surface border border-border flex items-center justify-center mx-auto mb-6">
              <span className="font-serif text-brand text-lg font-bold">{step + 1}</span>
            </div>
            
            {/* Question - HIGHER CONTRAST */}
            <EditorialHeading size="md" className="text-white mb-3 leading-tight">
              {steps[step].q}
            </EditorialHeading>
            
            {/* Description - IMPROVED CONTRAST */}
            <p className="text-zinc-300 text-sm max-w-xs mx-auto mb-10 leading-relaxed">
              {steps[step].desc}
            </p>
            
            {/* Buttons - BETTER CONTRAST */}
            <div className="flex gap-3">
              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={() => handleAnswer(true)}
                className="flex-1"
              >
                <Check className="w-4 h-4" /> {t('landing.eligibility.yes')}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={() => handleAnswer(false)}
                className="flex-1"
              >
                <X className="w-4 h-4" /> {t('landing.eligibility.no')}
              </Button>
            </div>
          </div>
        ) : (
          <div
            key="result"
            className="text-center w-full max-w-xs mx-auto animate-in fade-in zoom-in-90 duration-500 ease-out"
          >
            <div className="w-20 h-20 bg-brand/15 rounded-full flex items-center justify-center mx-auto mb-6 border border-brand/30">
              <ShieldCheck className="w-10 h-10 text-brand" />
            </div>
            
            <EditorialHeading size="md" className="text-white mb-3">
              {t('landing.eligibility.complete_title')}
            </EditorialHeading>
            
            <p className="text-zinc-300 text-sm max-w-xs mx-auto mb-8 leading-relaxed">
              {t('landing.eligibility.complete_description')}
            </p>
            
            <div className="p-4 bg-brand/10 border border-brand/30 rounded-xl mb-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-4 h-4 text-brand mt-0.5 flex-shrink-0" />
                <p className="text-zinc-300 text-xs text-left">
                  {t('landing.eligibility.warning')}
                </p>
              </div>
            </div>
            
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={reset}
              className="text-zinc-400 hover:text-white"
            >
              {t('landing.eligibility.restart')}
            </Button>
          </div>
        )}
    </div>
  );
}
