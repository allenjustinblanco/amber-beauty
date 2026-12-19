export type AppointmentStatus =
  | 'inquiry'
  | 'confirmed'
  | 'deposit_paid'
  | 'completed'
  | 'cancelled'
  | 'no_show';

export type PaymentKind = 'deposit' | 'balance' | 'full' | 'refund';
export type PaymentStatus = 'paid' | 'pending' | 'failed' | 'refunded';

export type ClientTag = 'Bridal' | 'VIP' | 'Editorial' | 'Repeat' | 'Referral' | 'New';

export interface BeautyProfile {
  skinType: string;
  undertone: string;
  foundationShade: string;
  allergies: string;
  preferredLashes: string;
  lipCombo: string;
  lookNotes: string;
}

export interface ClientRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  instagram?: string;
  tags: ClientTag[];
  source: 'Cal.com' | 'Stripe' | 'Instagram' | 'Referral' | 'Manual';
  createdAt: string;
  notes: string;
  beautyProfile: BeautyProfile;
}

export interface ServiceRecord {
  id: string;
  slug: string;
  name: string;
  summary: string;
  durationMinutes: number;
  durationLabel: string;
  priceCents: number;
  depositCents: number;
  calEventSlug: string;
  stripePaymentLink: string;
  active: boolean;
}

export interface AppointmentRecord {
  id: string;
  clientId: string;
  serviceId: string;
  date: string; // YYYY-MM-DD
  time: string; // e.g. '10:00 AM'
  durationMinutes: number;
  location: string;
  status: AppointmentStatus;
  priceCents: number;
  depositCents: number;
  depositPaidCents: number;
  balancePaidCents: number;
  notes: string;
  calcomBookingId?: string;
  calcomUrl?: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  appointmentId?: string;
  clientId: string;
  amountCents: number;
  kind: PaymentKind;
  status: PaymentStatus;
  method: 'Stripe Card' | 'Stripe Link' | 'Apple Pay' | 'Cash / Zelle';
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  createdAt: string;
  description: string;
}

export interface IntegrationConfig {
  calcomUsername: string;
  calcomBookingUrl: string;
  calcomWebhookEnabled: boolean;
  stripeDepositMode: 'payment_links' | 'checkout_api';
  stripePublishableKey: string;
  stripeWebhookEnabled: boolean;
  sanityProjectId: string;
  sanityDataset: string;
  sanityApiVersion: string;
  sanityConnected: boolean;
  webhookBaseUrl: string;
}

export interface CrmActivity {
  id: string;
  type: 'calcom' | 'stripe' | 'sanity' | 'client' | 'appointment';
  message: string;
  createdAt: string;
}

export interface CrmState {
  clients: ClientRecord[];
  services: ServiceRecord[];
  appointments: AppointmentRecord[];
  payments: PaymentRecord[];
  integrations: IntegrationConfig;
  activity: CrmActivity[];
}

export type CrmTab =
  | 'overview'
  | 'appointments'
  | 'clients'
  | 'payments'
  | 'services'
  | 'integrations';
