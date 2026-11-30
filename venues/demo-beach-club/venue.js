/* Written by the demo-link maker (npm run venue:demo) from the venue's intake. Do not edit: change the intake and run it again.
   DEMO: this page talks to no back end. Amounts are whole minor units of the venue's own currency. */
window.BUBL_VENUE = {
 "slug": "demo-beach-club",
 "name": "Demo Beach Club",
 "short": "Demo Beach",
 "season": "Summer 2027",
 "currency": "EUR",
 "minAge": 18,
 "accent": "#0E7C86",
 "logo": "assets/demo-beach-club-name-placeholder-not-a-logo.svg",
 "rules": {
  "extraMax": 0
 },
 "kinds": [
  {
   "key": "cabana",
   "label": "Cabana",
   "minMinor": 150000,
   "requestOnly": false,
   "cap": 8,
   "extraMinor": 15000,
   "where": "Front row, on the sand",
   "offers": [
    {
     "t": "Sunset bottle",
     "d": "One bottle and mixers when you pre-order"
    },
    {
     "t": "Towels and water included",
     "d": ""
    }
   ]
  },
  {
   "key": "daybed",
   "label": "Daybed",
   "minMinor": 60000,
   "requestOnly": false,
   "cap": 4,
   "extraMinor": 10000,
   "where": "Round the pool",
   "offers": []
  },
  {
   "key": "vip_cabana",
   "label": "VIP Cabana",
   "minMinor": null,
   "requestOnly": true,
   "cap": 10,
   "extraMinor": null,
   "where": "Either end of the front row",
   "offers": []
  }
 ],
 "sections": [
  {
   "key": "front",
   "label": "Front row"
  },
  {
   "key": "pool",
   "label": "Poolside"
  }
 ],
 "tables": [
  {
   "id": "C1",
   "name": "Cabana 1",
   "kind": "cabana",
   "section": "front",
   "x": 60,
   "z": 40
  },
  {
   "id": "C2",
   "name": "Cabana 2",
   "kind": "cabana",
   "section": "front",
   "x": 120,
   "z": 40
  },
  {
   "id": "C3",
   "name": "Cabana 3",
   "kind": "cabana",
   "section": "front",
   "x": 180,
   "z": 40
  },
  {
   "id": "C4",
   "name": "Cabana 4",
   "kind": "cabana",
   "section": "front",
   "x": 240,
   "z": 40
  },
  {
   "id": "D1",
   "name": "Daybed 1",
   "kind": "daybed",
   "section": "pool",
   "x": 40,
   "z": 120.5
  },
  {
   "id": "D2",
   "name": "Daybed 2",
   "kind": "daybed",
   "section": "pool",
   "x": 80,
   "z": 120.5
  },
  {
   "id": "D3",
   "name": "Daybed 3",
   "kind": "daybed",
   "section": "pool",
   "x": 120,
   "z": 120.5
  },
  {
   "id": "D4",
   "name": "Daybed 4",
   "kind": "daybed",
   "section": "pool",
   "x": 160,
   "z": 120.5
  },
  {
   "id": "D5",
   "name": "Daybed 5",
   "kind": "daybed",
   "section": "pool",
   "x": 200,
   "z": 120.5
  },
  {
   "id": "D6",
   "name": "Daybed 6",
   "kind": "daybed",
   "section": "pool",
   "x": 240,
   "z": 120.5
  },
  {
   "id": "V1",
   "name": "VIP Cabana 1",
   "kind": "vip_cabana",
   "section": "front",
   "x": 0,
   "z": 40
  },
  {
   "id": "V2",
   "name": "VIP Cabana 2",
   "kind": "vip_cabana",
   "section": "front"
  }
 ],
 "events": [
  {
   "id": "opening",
   "date": "2027-06-05",
   "title": "Opening Party",
   "short": null,
   "tag": "Season opening",
   "about": "The first day of the season.",
   "doors": "12:00",
   "lineup": [
    [
     "DJ Example",
     "Headliner"
    ],
    [
     "The Warm-Up",
     ""
    ]
   ]
  },
  {
   "id": "closing",
   "date": "2027-09-25",
   "title": "Closing Party",
   "short": null,
   "tag": "",
   "about": "",
   "doors": "12:00",
   "lineup": []
  }
 ],
 "sessions": [
  {
   "id": "day",
   "label": "Beach day",
   "from": "10:00",
   "to": "19:00",
   "days": [
    0,
    1,
    2,
    3,
    4,
    5,
    6
   ],
   "arrivalSlots": [
    "10:00",
    "12:00",
    "14:00"
   ]
  }
 ],
 "ticketTypes": [
  {
   "id": "day_pass",
   "label": "Day pass",
   "sub": "Entry and a sunbed",
   "priceMinor": 6000
  },
  {
   "id": "sunset",
   "label": "Sunset entry",
   "sub": "From 17:00",
   "priceMinor": 3550
  }
 ]
};
