import { getGateServices, getAirports } from "./gateService.js";

class Chatbot {
  constructor() {
    // Initialize any necessary properties or states
    this.pendingGateQuery = null; // { gate: 'Gate 14B', type: 'food' }
    console.log("Chatbot initialized");
  }

  async loadGateServices() {
    if (!this.gateServices) {
      try {
        console.log("Loading gate services from JSON...");
        const response = await fetch("./chatbot/gateServices.json");
        if (!response.ok) throw new Error(`Failed to load JSON: ${response.status}`);
        this.gateServices = await response.json();
        console.log("Loaded gate services:", this.gateServices);
      } catch (err) {
        console.error('Failed to load gateServices.json', err);
        // keep this.gateServices undefined so fallbacks can work, but avoid throwing
        this.gateServices = {};
      }
    }
  }

  async getResponse(userInput) {
    await this.loadGateServices();

    // If we are waiting for a 3-letter airport code to resolve a previous gate query
    if (this.pendingGateQuery && /^[A-Za-z]{3}$/.test(userInput.trim())) {
      const code = userInput.trim().toUpperCase();
      const gate = this.pendingGateQuery.gate;
      // If the pending query included candidate airports, validate the provided code
      if (this.pendingGateQuery.candidates && !this.pendingGateQuery.candidates.includes(code)) {
        return `I didn't find ${code} among the candidate airports (${this.pendingGateQuery.candidates.join(', ')}). Please provide one of those codes.`;
      }
      const services = getGateServices(code, gate, this.gateServices);
      const qtype = this.pendingGateQuery.type;
      this.pendingGateQuery = null;
      if (!services) {
        return `Sorry, I couldn't find information for ${gate} at ${code}.`;
      }
      // Format response based on the original query type
      if (qtype === 'food') {
        const food = services.food && services.food.length ? `${services.food[0].name} ${services.food[0].distance}` : 'No food info';
        const shops = services.shops && services.shops.length ? services.shops.map(s => (s.name ? s.name : s)).join(', ') : 'N/A';
        return `Here are the services at ${gate} (${code}): Food - ${food}. Shops: ${shops}.`;
      } else if (qtype === 'prayer') {
        const prayerRooms = services.prayerRooms || [];
        if (prayerRooms.length === 0) return `Sorry, I couldn't find a prayer room near ${gate} at ${code}.`;
        const first = prayerRooms[0];
        const firstName = first.name || first;
        const firstDistance = first.distance ? ` ${first.distance} away` : '';
        let response = `There’s a ${firstName}${firstDistance}.`;
        if (prayerRooms.length > 1) {
          response += ` Also nearby: ${prayerRooms.slice(1).map(r => (r.name ? r.name : r)).join(', ')}.`;
        }
        return response;
      } else if (qtype === 'toy') {
        const toyOptions = services.toyShops || [];
        if (toyOptions.length === 0) return `Sorry, I couldn't find a toy shop near ${gate} at ${code}.`;
        const first = toyOptions[0];
        const name = first.name || first;
        const dist = first.distance ? ` ${first.distance} away` : '';
        let response = `There’s a ${name}${dist}.`;
        if (toyOptions.length > 1) response += ` Also nearby: ${toyOptions.slice(1).map(t => (t.name ? t.name : t)).join(', ')}.`;
        return response;
      } else if (qtype === 'book') {
        const bookOptions = services.bookStores || [];
        if (bookOptions.length === 0) return `Sorry, I couldn't find a bookstore near ${gate} at ${code}.`;
        const first = bookOptions[0];
        const name = first.name || first;
        const dist = first.distance ? ` ${first.distance} away` : '';
        let response = `There’s a ${name}${dist}.`;
        if (bookOptions.length > 1) response += ` Also nearby: ${bookOptions.slice(1).map(b => (b.name ? b.name : b)).join(', ')}.`;
        return response;
      } else if (qtype === 'pharmacy') {
        const pharmOptions = services.pharmacies || [];
        if (pharmOptions.length === 0) return `Sorry, I couldn't find a pharmacy near ${gate} at ${code}.`;
        const first = pharmOptions[0];
        const name = first.name || first;
        const dist = first.distance ? ` ${first.distance} away` : '';
        let response = `There’s a ${name}${dist}.`;
        if (pharmOptions.length > 1) response += ` Also nearby: ${pharmOptions.slice(1).map(p => (p.name ? p.name : p)).join(', ')}.`;
        return response;
      } else if (qtype === 'jewellery') {
        const jewOptions = services.jewelleryShops || [];
        if (jewOptions.length === 0) return `Sorry, I couldn't find a jewellery shop near ${gate} at ${code}.`;
        const first = jewOptions[0];
        const name = first.name || first;
        const dist = first.distance ? ` ${first.distance} away` : '';
        let response = `There’s a ${name}${dist}.`;
        if (jewOptions.length > 1) response += ` Also nearby: ${jewOptions.slice(1).map(j => (j.name ? j.name : j)).join(', ')}.`;
        return response;
      }
      else if (qtype === 'shop' || qtype === 'shops') {
        const shopOptions = services ? (services.shops || []) : [];
        if (shopOptions.length === 0) return `Sorry, I couldn't find shops near ${gate} at ${code}.`;
        const first = shopOptions[0];
        const name = first.name || first;
        const dist = first.distance ? ` ${first.distance} away` : '';
        let response = `There’s a ${name}${dist}.`;
        if (shopOptions.length > 1) response += ` Also nearby: ${shopOptions.slice(1).map(s => (s.name ? s.name : s)).join(', ')}.`;
        return response;
      }
      else if (qtype === 'lounge') {
        const loungeOptions = services.lounges || [];
        if (loungeOptions.length === 0) return `Sorry, I couldn't find a lounge near ${gate} at ${code}.`;
        const first = loungeOptions[0];
        const name = first.name || first;
        const dist = first.distance ? ` ${first.distance} away` : '';
        let response = `There’s a ${name}${dist}.`;
        if (loungeOptions.length > 1) response += ` Also nearby: ${loungeOptions.slice(1).map(l => (l.name ? l.name : l)).join(', ')}.`;
        return response;
      }
      // default fallback
      return `Here are the services at ${gate} (${code}).`;
    }

    const gate = this.extractGateNumber ? this.extractGateNumber(userInput) : userInput;
    console.log("Extracted gate:", gate);

    // Prayer room handler - require airport code
    if (/prayer\s*room/i.test(userInput)) {
      const codeFromMessage = this.extractAirportCode(userInput);
      if (codeFromMessage && gate) {
        const services = getGateServices(codeFromMessage, gate, this.gateServices);
        const prayerRooms = services ? (services.prayerRooms || []) : [];
        if (prayerRooms.length === 0) return `Sorry, I couldn't find a prayer room near ${gate} at ${codeFromMessage}.`;
        const first = prayerRooms[0];
        const firstName = first.name || first;
        const firstDistance = first.distance ? ` ${first.distance} away` : '';
        let response = `There’s a ${firstName}${firstDistance}.`;
        if (prayerRooms.length > 1) {
          response += ` Also nearby: ${prayerRooms.slice(1).map(r => (r.name ? r.name : r)).join(', ')}.`;
        }
        return response;
      }
      if (gate) {
        this.pendingGateQuery = { gate, type: 'prayer' };
        return 'Airport code?';
      }
      return "Sorry, I couldn't find a prayer room near that gate.";
    }

    // Food handler
    else if (/food|restaurant|cafe|eat/i.test(userInput)) {
      // Require an airport code to answer gate-specific queries. Extract if present.
      const codeFromMessage = this.extractAirportCode(userInput);
      if (codeFromMessage && gate) {
        const services = getGateServices(codeFromMessage, gate, this.gateServices);
        if (services && services.food && services.food.length > 0) {
          const first = services.food[0];
          const shops = services.shops && services.shops.length ? services.shops.map(s => (s.name ? s.name : s)).join(', ') : 'N/A';
          return `There’s a ${first.name} ${first.distance} away near ${gate} at ${codeFromMessage}. Shops: ${shops}.`;
        }
        return `Sorry, I couldn't find food options for ${gate} at ${codeFromMessage}.`;
      }

      // If no airport code present, ask for it and set pending state
      if (gate) {
        this.pendingGateQuery = { gate, type: 'food' };
        return 'Airport code?';
      }

      return "Sorry, I couldn't find food options near that gate.";
    }

    // Shops / lifestyle handler - require airport code for gate-specific queries
    else if (/lifestyle\s*shop|lifestyle/i.test(userInput)) {
      const codeFromMessage = this.extractAirportCode(userInput);
      if (codeFromMessage && gate) {
        const services = getGateServices(codeFromMessage, gate, this.gateServices);
        const shopOptions = services ? (services.shops || []) : [];
        if (shopOptions.length === 0) return `Sorry, I couldn't find shops near ${gate} at ${codeFromMessage}.`;
        const first = shopOptions[0];
        const name = first.name || first;
        const dist = first.distance ? ` ${first.distance} away` : '';
        let response = `There’s a ${name}${dist}.`;
        if (shopOptions.length > 1) response += ` Also nearby: ${shopOptions.slice(1).map(s => (s.name ? s.name : s)).join(', ')}.`;
        return response;
      }
      if (gate) {
        this.pendingGateQuery = { gate, type: 'shop' };
        return 'Airport code?';
      }
      return "Sorry, I couldn't find shops near that gate.";
    }

    else if (/lounge|lounges/i.test(userInput)) {
      const codeFromMessage = this.extractAirportCode(userInput);
      if (codeFromMessage && gate) {
        const services = getGateServices(codeFromMessage, gate, this.gateServices);
        const loungeOptions = services ? (services.lounges || []) : [];
        if (loungeOptions.length === 0) return `Sorry, I couldn't find a lounge near ${gate} at ${codeFromMessage}.`;
        const first = loungeOptions[0];
        const name = first.name || first;
        const dist = first.distance ? ` ${first.distance} away` : '';
        let response = `There’s a ${name}${dist}.`;
        if (loungeOptions.length > 1) response += ` Also nearby: ${loungeOptions.slice(1).map(l => (l.name ? l.name : l)).join(', ')}.`;
        return response;
      }
      if (gate) {
        this.pendingGateQuery = { gate, type: 'lounge' };
        return 'Airport code?';
      }
      return "Sorry, I couldn't find a lounge near that gate.";
    }

    else if (/boarding\s*rules|instructions/i.test(userInput)) {
      const rules = "Passengers must arrive at least 45 minutes before departure. Keep your ID and boarding pass ready for inspection.";
      return this.summarizeBoardingRules(rules);
    }

    else if (/book\s*store|bookstore/i.test(userInput)) {
      const codeFromMessage = this.extractAirportCode(userInput);
      if (codeFromMessage && gate) {
        const services = getGateServices(codeFromMessage, gate, this.gateServices);
        const bookStoreOptions = services ? (services.bookStores || []) : [];
        if (bookStoreOptions.length === 0) return `Sorry, I couldn't find a bookstore near ${gate} at ${codeFromMessage}.`;
        const first = bookStoreOptions[0];
        const name = first.name || first;
        const dist = first.distance ? ` ${first.distance} away` : '';
        let response = `There’s a ${name}${dist}.`;
        if (bookStoreOptions.length > 1) response += ` Also nearby: ${bookStoreOptions.slice(1).map(b => (b.name ? b.name : b)).join(', ')}.`;
        return response;
      }
      if (gate) {
        this.pendingGateQuery = { gate, type: 'book' };
        return 'Airport code?';
      }
      return "Sorry, I couldn't find a bookstore near that gate.";
    }

    else if (/pharmacy|medical/i.test(userInput)) {
      const codeFromMessage = this.extractAirportCode(userInput);
      if (codeFromMessage && gate) {
        const services = getGateServices(codeFromMessage, gate, this.gateServices);
        const pharmacyOptions = services ? (services.pharmacies || []) : [];
        if (pharmacyOptions.length === 0) return `Sorry, I couldn't find a pharmacy near ${gate} at ${codeFromMessage}.`;
        const first = pharmacyOptions[0];
        const name = first.name || first;
        const dist = first.distance ? ` ${first.distance} away` : '';
        let response = `There’s a ${name}${dist}.`;
        if (pharmacyOptions.length > 1) response += ` Also nearby: ${pharmacyOptions.slice(1).map(p => (p.name ? p.name : p)).join(', ')}.`;
        return response;
      }
      if (gate) {
        this.pendingGateQuery = { gate, type: 'pharmacy' };
        return 'Airport code?';
      }
      return "Sorry, I couldn't find a pharmacy near that gate.";
    }

    else if (/toy\s*shop|toys/i.test(userInput)) {
      const codeFromMessage = this.extractAirportCode(userInput);
      if (codeFromMessage && gate) {
        const services = getGateServices(codeFromMessage, gate, this.gateServices);
        const toyShopOptions = services ? (services.toyShops || []) : [];
        if (toyShopOptions.length === 0) return `Sorry, I couldn't find a toy shop near ${gate} at ${codeFromMessage}.`;
        const first = toyShopOptions[0];
        const name = first.name || first;
        const dist = first.distance ? ` ${first.distance} away` : '';
        let response = `There’s a ${name}${dist}.`;
        if (toyShopOptions.length > 1) response += ` Also nearby: ${toyShopOptions.slice(1).map(t => (t.name ? t.name : t)).join(', ')}.`;
        return response;
      }
      if (gate) {
        this.pendingGateQuery = { gate, type: 'toy' };
        return 'Airport code?';
      }
      return "Sorry, I couldn't find a toy shop near that gate.";
    }

    else if (/jewellery\s*shop|jewelry|jewellery/i.test(userInput)) {
      const codeFromMessage = this.extractAirportCode(userInput);
      if (codeFromMessage && gate) {
        const services = getGateServices(codeFromMessage, gate, this.gateServices);
        const jewelleryShopOptions = services ? (services.jewelleryShops || []) : [];
        if (jewelleryShopOptions.length === 0) return `Sorry, I couldn't find a jewellery shop near ${gate} at ${codeFromMessage}.`;
        const first = jewelleryShopOptions[0];
        const name = first.name || first;
        const dist = first.distance ? ` ${first.distance} away` : '';
        let response = `There’s a ${name}${dist}.`;
        if (jewelleryShopOptions.length > 1) response += ` Also nearby: ${jewelleryShopOptions.slice(1).map(j => (j.name ? j.name : j)).join(', ')}.`;
        return response;
      }
      if (gate) {
        this.pendingGateQuery = { gate, type: 'jewellery' };
        return 'Airport code?';
      }
      return "Sorry, I couldn't find a jewellery shop near that gate.";
    }

    // Add more types (lounges) as needed

    return "Sorry, I couldn't understand your request.";
  }

  getJewelleryShopOptions(location) {
  const source = this.gateServices || {};
  if (source[location] && source[location].jewelleryShops) {
    console.log("getJewelleryShopOptions found:", source[location].jewelleryShops);
    return source[location].jewelleryShops;
  }
  console.log("getJewelleryShopOptions default for location:", location);
  return [];
}


  getToyShopOptions(location) {
  const source = this.gateServices || {};
  if (source[location] && source[location].toyShops) {
    console.log("getToyShopOptions found:", source[location].toyShops);
    return source[location].toyShops;
  }
  console.log("getToyShopOptions default for location:", location);
  return [];
}
  getPharmacyOptions(location) {
  const source = this.gateServices || {};
  if (source[location] && source[location].pharmacies) {
    console.log("getPharmacyOptions found:", source[location].pharmacies);
    return source[location].pharmacies;
  }
  console.log("getPharmacyOptions default for location:", location);
  return [];
}
  getBookStoreOptions(location) {
    const source = this.gateServices || {};
    if (source[location] && source[location].bookStores) {
        console.log("getBookStoreOptions found:", source[location].bookStores);
        return source[location].bookStores;
    }
    console.log("getBookStoreOptions default for location:", location);
    return [];
}

  extractGateNumber(userInput) {
    if (!userInput) return null;
    // Match 'gate' followed by alphanumeric token (letters/digits), e.g. 'Gate 14B', 'Gate A', 'Gate A10'
    const match = userInput.match(/gate\s*([A-Za-z0-9]+)\b/i);
    if (!match || !match[1]) return null;
    const token = match[1].trim().toUpperCase();
    const gate = `GATE ${token}`;
    console.log("extractGateNumber input:", userInput, "output:", gate);
    return gate;
  }

  extractAirportCode(userInput) {
    if (!userInput) return null;
    // First look for patterns like 'at DEL' or 'in DEL' or 'airport DEL' (case-insensitive)
    const m1 = userInput.match(/(?:at|in|airport|code)\s+([A-Za-z]{3})\b/i);
    if (m1 && m1[1]) return m1[1].toUpperCase();
    // Next accept an all-uppercase 3-letter token (e.g., DEL, JFK)
    const m2 = userInput.match(/\b([A-Z]{3})\b/);
    if (m2 && m2[1]) return m2[1].toUpperCase();
    return null;
  }

  summarizeBoardingRules(rules) {
    // Simple example: extract key instructions
    if (/arrive/i.test(rules) && /early/i.test(rules)) {
      return "Arrive 45 mins early. Keep your ID and boarding pass ready.";
    }
    // Add more patterns as needed
    return "Please arrive early and keep your documents ready.";
  }
  getFoodOptions(location) {
    // Use loaded JSON if available, otherwise fallback to imported JS
    const source = this.gateServices || {};
    console.log("getFoodOptions source:", source);
    console.log("getFoodOptions location:", location);
    console.log("getFoodOptions source[location]:", source[location]);
    if (source[location] && source[location].food) {
      console.log("getFoodOptions found:", source[location].food);
      return source[location].food;
    }
    console.log("getFoodOptions default for location:", location);
    return [];
  }

  recommendNearbyServices(location) {
    const foodOptions = this.getFoodOptions(location);
    console.log("recommendNearbyServices foodOptions:", foodOptions);
    return {
      food: foodOptions.map(
        (opt) => `${opt.name} ${opt.distance ? `(${opt.distance} away)` : ""}`
      ),
      shops: this.getShopOptions(location),
      prayerRooms: this.getPrayerRoomOptions(location),
      lounges: this.getLoungeOptions(location),
    };
  }

  getShopOptions(location) {
    const source = this.gateServices || {};
    if (source[location] && source[location].shops) {
      console.log("getShopOptions found:", source[location].shops);
      return source[location].shops;
    }
    console.log("getShopOptions default for location:", location);
    return ["Shop A", "Shop B", "Shop C"];
  }

  getPrayerRoomOptions(location) {
    const source = this.gateServices || {};
    if (source[location] && source[location].prayerRooms) {
      console.log("getPrayerRoomOptions found:", source[location].prayerRooms);
      return source[location].prayerRooms;
    }
    console.log("getPrayerRoomOptions default for location:", location);
    return ["Prayer Room A", "Prayer Room B"];
  }

  getLoungeOptions(location) {
    const source = this.gateServices || {};
    if (source[location] && source[location].lounges) {
      console.log("getLoungeOptions found:", source[location].lounges);
      return source[location].lounges;
    }
    console.log("getLoungeOptions default for location:", location);
    return ["Lounge A", "Lounge B"];
  }

  summarizeBoardingRules(rules) {
    return this.summarizeText(rules);
  }

  generateTravelPlan(steps) {
    return steps.map((step, index) => `${index + 1}. ${step}`).join("\n");
  }

  createPersonalizedItinerary(data) {
    return this.cleanData(data);
  }

  summarizeText(text) {
    return text.split(" ").slice(0, 20).join(" ") + "...";
  }

  cleanData(data) {
    return data;
  }
}

export default Chatbot;
