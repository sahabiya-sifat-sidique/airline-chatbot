// This module exposes helper functions that operate on a runtime-provided data object
// to avoid requiring JSON module import support in the browser.

function normalizeCode(code) {
    return (code || '').toUpperCase();
}

export function getAirports(data) {
    const src = data || {};
    return Object.keys(src);
}

export function getGates(airportCode, data) {
    const src = data || {};
    const code = normalizeCode(airportCode);
    if (!src[code]) return [];
    return Object.keys(src[code]);
}

export function getGateServices(airportCode, gate, data) {
    const src = data || {};
    const code = normalizeCode(airportCode);
    const gates = src[code];
    if (!gates) return null;
    if (gates[gate]) return gates[gate];
    const matchKey = Object.keys(gates).find(k => k.toUpperCase() === (gate || '').toUpperCase());
    return matchKey ? gates[matchKey] : null;
}

export default {};