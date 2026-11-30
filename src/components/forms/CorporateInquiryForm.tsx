'use client';

import { useState, useRef, useEffect } from 'react';
import Input from '@/components/ui/Input';
import GDPRConsent from '@/components/ui/GDPRConsent';
import Button from '@/components/ui/Button';
import { COLLABORATION_TYPES, COLLABORATION_TYPES_FR } from '@/lib/constants';
import { useCopy } from '@/lib/i18n';

const COPY = {
  en: {
    required: 'Required',
    invalidEmail: 'Invalid email',
    consent: 'You must consent to data processing to submit this form.',
    failed: 'Something went wrong. Please try again.',
    network: 'Network error. Please check your connection and try again.',
    doneTitle: 'Message Received',
    doneBody: 'Thank you for reaching out to Quanta Foundry. We will get back to you within 3 business days.',
    name: 'Full Name', namePh: 'Your full name',
    org: 'Company / University / Organization', orgPh: 'Name of your organization',
    role: 'Role / Affiliation', rolePh: 'Your role or affiliation',
    email: 'Email', emailPh: 'your.email@example.com',
    interest: 'Collaboration Interest', select: 'Select an option...',
    timeline: 'Timeline (Optional)', timelinePh: 'Expected timeline',
    message: 'Message', messagePh: 'Tell us about your organization, idea, or use case and how you would like to collaborate...',
    submit: 'Submit Inquiry',
    labels: undefined as Record<string, string> | undefined,
  },
  fr: {
    required: 'Obligatoire',
    invalidEmail: 'Adresse e-mail invalide',
    consent: 'Vous devez accepter le traitement de vos données pour envoyer ce formulaire.',
    failed: 'Une erreur s’est produite. Veuillez réessayer.',
    network: 'Erreur réseau. Vérifiez votre connexion et réessayez.',
    doneTitle: 'Message reçu',
    doneBody: 'Merci d’avoir contacté Quanta Foundry. Nous vous répondrons sous 3 jours ouvrés.',
    name: 'Nom complet', namePh: 'Vos prénom et nom',
    org: 'Entreprise / université / organisation', orgPh: 'Nom de votre organisation',
    role: 'Fonction / rattachement', rolePh: 'Votre fonction ou rattachement',
    email: 'E-mail', emailPh: 'votre.email@exemple.com',
    interest: 'Type de collaboration', select: 'Choisissez une option…',
    timeline: 'Calendrier (facultatif)', timelinePh: 'Calendrier envisagé',
    message: 'Message', messagePh: 'Présentez votre organisation, votre idée ou votre cas d’usage, et la façon dont vous souhaitez collaborer…',
    submit: 'Envoyer la demande',
    labels: COLLABORATION_TYPES_FR as Record<string, string> | undefined,
  },
};
import { CheckCircle, AlertCircle } from 'lucide-react';

export default function CorporateInquiryForm() {
  const c = useCopy(COPY);
  const formOpenTime = useRef<number>(Date.now());

  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [collaborationInterest, setCollaborationInterest] = useState('');
  const [timeline, setTimeline] = useState('');
  const [message, setMessage] = useState('');
  const [gdprConsent, setGdprConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    formOpenTime.current = Date.now();
  }, []);

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (!fullName.trim()) errs.fullName = c.required;
    if (!organization.trim()) errs.organization = c.required;
    if (!role.trim()) errs.role = c.required;
    if (!email.trim()) errs.email = c.required;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = c.invalidEmail;
    if (!collaborationInterest) errs.collaborationInterest = c.required;
    if (!message.trim()) errs.message = c.required;
    if (!gdprConsent) errs.gdpr = c.consent;
    
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setServerError('');

    try {
      const res = await fetch('/api/corporate-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          organization,
          role,
          email,
          collaborationInterest,
          timeline,
          message,
          gdprConsent,
          website: honeypot,
          formOpenDuration: Date.now() - formOpenTime.current,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error || c.failed);
      } else {
        setIsSuccess(true);
      }
    } catch {
      setServerError(c.network);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isSuccess) {
    return (
      <div className="text-center py-12 px-6">
        <CheckCircle className="mx-auto text-emerald-500 mb-4" size={48} />
        <h3 className="text-xl font-bold text-[#0A1929] mb-2">{c.doneTitle}</h3>
        <p className="text-[#2C3E50]">{c.doneBody}</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {/* Honeypot */}
      <input
        type="text"
        name="website"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Input
          label={c.name}
          name="name"
          placeholder={c.namePh}
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={errors.fullName}
        />
        <Input
          label={c.org}
          name="company"
          placeholder={c.orgPh}
          required
          value={organization}
          onChange={(e) => setOrganization(e.target.value)}
          error={errors.organization}
        />
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Input
          label={c.role}
          name="role"
          placeholder={c.rolePh}
          required
          value={role}
          onChange={(e) => setRole(e.target.value)}
          error={errors.role}
        />
        <Input
          label={c.email}
          name="email"
          type="email"
          placeholder={c.emailPh}
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
      </div>
      
      <Input
        label={c.interest}
        name="collaborationType"
        options={COLLABORATION_TYPES}
        optionLabels={c.labels}
        selectPlaceholder={c.select}
        required
        value={collaborationInterest}
        onChange={(e) => setCollaborationInterest(e.target.value)}
        error={errors.collaborationInterest}
      />
      
      <Input
        label={c.timeline}
        name="timeline"
        placeholder={c.timelinePh}
        value={timeline}
        onChange={(e) => setTimeline(e.target.value)}
      />
      
      <Input
        label={c.message}
        name="message"
        textarea
        placeholder={c.messagePh}
        required
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        error={errors.message}
      />
      
      <GDPRConsent
        checked={gdprConsent}
        onChange={setGdprConsent}
        error={errors.gdpr}
      />

      {serverError && (
        <div className="flex items-center gap-2 text-red-500 text-sm">
          <AlertCircle size={16} />
          <span>{serverError}</span>
        </div>
      )}

      <Button
        type="submit"
        loading={isSubmitting}
        className="w-full"
        id="corporate-inquiry-submit"
      >
        {c.submit}
      </Button>
    </form>
  );
}
