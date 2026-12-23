// Interne Betriebsmails: optionale Direktkopie aus privater Server-Konfiguration.
export function interneBlindkopie(env, an) {
  const kopie = String(env.AICE_SYSTEM_MAIL_COPY_TO || '').trim();
  return kopie && kopie.toLowerCase() !== String(an || '').trim().toLowerCase()
    ? { bcc: [kopie] }
    : {};
}
