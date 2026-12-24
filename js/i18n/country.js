// The country of the player, for the dates and customs of the events (see js/Events.js) and
// for words that change inside a language. It comes from the time zone of the device, so it
// works without internet and asks for nothing. The language doesn't tell it: Spanish is
// spoken in more than twenty countries. Only the countries that change something are here.
const timeZones = {
    BR: [
        'America/Sao_Paulo', 'America/Bahia', 'America/Fortaleza', 'America/Recife', 'America/Maceio', 'America/Belem', 'America/Santarem',
        'America/Araguaina', 'America/Manaus', 'America/Cuiaba', 'America/Campo_Grande', 'America/Porto_Velho', 'America/Boa_Vista',
        'America/Rio_Branco', 'America/Porto_Acre', 'America/Eirunepe', 'America/Noronha'
    ],
    PT: ['Europe/Lisbon', 'Atlantic/Madeira', 'Atlantic/Azores'],
    IT: ['Europe/Rome'],
    DE: ['Europe/Berlin', 'Europe/Busingen'],
    BO: ['America/La_Paz'],
    CO: ['America/Bogota'],
    EC: ['America/Guayaquil', 'Pacific/Galapagos'],
    PA: ['America/Panama'],
    VE: ['America/Caracas'],
    ES: ['Europe/Madrid', 'Africa/Ceuta', 'Atlantic/Canary'],
    MX: [
        'America/Mexico_City', 'America/Cancun', 'America/Merida', 'America/Monterrey', 'America/Matamoros', 'America/Chihuahua',
        'America/Ciudad_Juarez', 'America/Ojinaga', 'America/Hermosillo', 'America/Mazatlan', 'America/Bahia_Banderas', 'America/Tijuana'
    ],
    // And every one that starts with America/Argentina/.
    AR: ['America/Buenos_Aires', 'America/Cordoba', 'America/Catamarca', 'America/Jujuy', 'America/Mendoza', 'America/Rosario'],
    UY: ['America/Montevideo'],
    PY: ['America/Asuncion'],
    DO: ['America/Santo_Domingo'],
    PR: ['America/Puerto_Rico'],
    FR: ['Europe/Paris'],
    BE: ['Europe/Brussels'],
    LU: ['Europe/Luxembourg'],
    CH: ['Europe/Zurich']
};

// Null for the other countries. Some browsers hide the time zone behind UTC: there, the
// country is the one in the language, like the MX of es-MX.
export function findCountry(timeZone, locale = '') {
    if (timeZone?.startsWith('America/Argentina/')) return 'AR';
    if (!timeZone || /^(Etc\/|UTC$|GMT$)/.test(timeZone)) {
        const region = locale.split('-').slice(1).find(part => /^[A-Z]{2}$/.test(part));
        return Object.hasOwn(timeZones, region ?? '') ? region : null;
    }
    return Object.keys(timeZones).find(country => timeZones[country].includes(timeZone)) ?? null;
}

// The tests, without a page, run without a country.
export const country = globalThis.document
    ? findCountry(Intl.DateTimeFormat().resolvedOptions().timeZone, globalThis.navigator?.language) : null;
