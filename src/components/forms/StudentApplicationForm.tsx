'use client';

import { useState } from 'react';
import FormProvider from './FormProvider';
import Input from '@/components/ui/Input';
import GDPRConsent from '@/components/ui/GDPRConsent';
import Button from '@/components/ui/Button';
import { FORMSPREE_IDS } from '@/lib/constants';
import { focusAreas, focusAreasByLang } from '@/data/focusAreas';
import { useCopy, useTranslation } from '@/lib/i18n';

const COPY = {
  en: {
    doneTitle: 'Application Received',
    doneBody: 'Thank you for your application! We will review your submission and contact you within 5 business days.',
    consent: 'You must consent to data processing to submit this form.',
    name: 'Full Name', namePh: 'Your full name',
    email: 'Email', emailPh: 'you@example.com',
    linkedIn: 'LinkedIn Profile',
    domain: 'Domain of Interest', select: 'Select an option...',
    background: 'Professional Background', backgroundPh: 'Briefly describe your current role, experience, and technical background...',
    motivation: 'Motivation', motivationPh: 'Why are you interested in this domain? What do you hope to achieve?',
    error: 'There was an error submitting your form. Please try again.',
    submit: 'Submit Application',
  },
  fr: {
    doneTitle: 'Candidature reçue',
    doneBody: 'Merci pour votre candidature ! Nous l’étudierons et vous contacterons sous 5 jours ouvrés.',
    consent: 'Vous devez accepter le traitement de vos données pour envoyer ce formulaire.',
    name: 'Nom complet', namePh: 'Vos prénom et nom',
    email: 'E-mail', emailPh: 'vous@exemple.com',
    linkedIn: 'Profil LinkedIn',
    domain: 'Domaine d’intérêt', select: 'Choisissez une option…',
    background: 'Parcours professionnel', backgroundPh: 'Décrivez brièvement votre poste actuel, votre expérience et votre parcours technique…',
    motivation: 'Motivation', motivationPh: 'Pourquoi ce domaine vous intéresse-t-il ? Qu’espérez-vous en retirer ?',
    error: 'Une erreur s’est produite lors de l’envoi. Veuillez réessayer.',
    submit: 'Envoyer ma candidature',
  },
};
import { CheckCircle, AlertCircle } from 'lucide-react';

export default function StudentApplicationForm() {
  const [gdprConsent, setGdprConsent] = useState(false);
  const [gdprError, setGdprError] = useState('');

  const c = useCopy(COPY);
  const { lang } = useTranslation();
  // The value sent stays the English title; the label follows the language.
  const focusAreaOptions = focusAreas.map((p) => p.title);
  const focusAreaLabels = Object.fromEntries(focusAreas.map((p, i) => [p.title, focusAreasByLang[lang][i]?.title ?? p.title]));

  return (
    <FormProvider formId={FORMSPREE_IDS.studentApplication}>
      {({ handleSubmit, isSubmitting, isSuccess, hasErrors }) => {
        if (isSuccess) {
          return (
            <div className="text-center py-12 px-6">
              <CheckCircle className="mx-auto text-emerald-500 mb-4" size={48} />
              <h3 className="text-xl font-bold text-[#0A1929] mb-2">{c.doneTitle}</h3>
              <p className="text-[#2C3E50]">{c.doneBody}</p>
            </div>
          );
        }

        const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
          if (!gdprConsent) {
            e.preventDefault();
            setGdprError(c.consent);
            return;
          }
          setGdprError('');
          handleSubmit(e);
        };

        return (
          <form onSubmit={onSubmit} className="space-y-5">
            {/* Honeypot */}
            <input type="text" name="_gotcha" className="hidden" tabIndex={-1} autoComplete="off" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Input label={c.name} name="name" placeholder={c.namePh} required />
              <Input label={c.email} name="email" type="email" placeholder={c.emailPh} required />
            </div>
            <Input label={c.linkedIn} name="linkedIn" type="url" placeholder="https://linkedin.com/in/..." />
            <Input
              label={c.domain}
              name="domainOfInterest"
              options={focusAreaOptions}
              optionLabels={focusAreaLabels}
              selectPlaceholder={c.select}
              required
            />
            <Input label={c.background} name="background" textarea placeholder={c.backgroundPh} required />
            <Input label={c.motivation} name="motivation" textarea placeholder={c.motivationPh} required />
            <GDPRConsent checked={gdprConsent} onChange={setGdprConsent} error={gdprError} />

            {hasErrors && (
              <div className="flex items-center gap-2 text-red-500 text-sm">
                <AlertCircle size={16} />
                <span>{c.error}</span>
              </div>
            )}

            <Button type="submit" loading={isSubmitting} className="w-full" id="student-application-submit">
              {c.submit}
            </Button>
          </form>
        );
      }}
    </FormProvider>
  );
}
