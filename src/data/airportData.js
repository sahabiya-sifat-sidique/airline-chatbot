const boardingRules = {
    general: "Passengers must arrive at the airport at least 2 hours before domestic flights and 3 hours before international flights.",
    checkIn: "Check-in can be done online or at the airport. Online check-in opens 24 hours before the flight.",
    baggage: {
        carryOn: "Each passenger is allowed one carry-on bag and one personal item.",
        checked: "Checked baggage allowances vary by airline. Please check with your airline for specific rules."
    },
    security: "All passengers must go through security screening. Liquids must be in containers of 100ml or less and placed in a clear, resealable plastic bag."
};

const nearbyServices = {
    food: [
        { name: "Airport Diner", type: "Restaurant", location: "Terminal A" },
        { name: "Quick Bites", type: "Fast Food", location: "Terminal B" },
        { name: "Coffee Corner", type: "Cafe", location: "Terminal C" }
    ],
    shops: [
        { name: "Duty-Free Shop", type: "Retail", location: "Terminal A" },
        { name: "Travel Essentials", type: "Convenience Store", location: "Terminal B" },
        { name: "Souvenir Shop", type: "Gift Shop", location: "Terminal C" }
    ],
    prayerRooms: [
        { location: "Near Gate 12", description: "Quiet room for prayer and reflection." },
        { location: "Near Gate 22", description: "Multi-faith prayer room available." }
    ],
    lounges: [
        { name: "Sky Lounge", location: "Terminal A", access: "Available for premium passengers and members." },
        { name: "Relax Lounge", location: "Terminal B", access: "Open to all passengers for a fee." }
    ]
};

export { boardingRules, nearbyServices };