import { clientSchema } from './client';
import { serviceSchema } from './service';
import { appointmentSchema } from './appointment';
import { paymentSchema } from './payment';

export const schemaTypes = [
  clientSchema,
  serviceSchema,
  appointmentSchema,
  paymentSchema,
];
