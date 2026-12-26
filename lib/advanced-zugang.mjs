import { versiegeln, oeffnen } from './check-siegel.mjs';

/* Der ausführliche Report (Advanced Business Screening) läuft nur mit einem Zugang, den AICE unter /intern/advanced
   nach der Anmeldung erzeugt. Der Zugang ist versiegelt und eine Stunde gültig (siehe check-siegel.mjs). */
const ART = 'advanced-zugang';
export const advancedZugang = env => versiegeln({ art: ART }, env);
export async function hatAdvancedZugang(zugang, env) {
  if (!zugang) return false;
  const z = await oeffnen(zugang, env);
  return !!(z.report && z.report.art === ART);
}
