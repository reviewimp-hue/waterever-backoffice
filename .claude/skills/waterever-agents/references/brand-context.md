# Brand context — Water Ever

## Essence

**Purpose:** Elevate hydration to a daily experience of care, beauty, and exclusivity.

**Core concept:** Hydration with intention.

**Positioning:** Water Ever operates in the *quiet luxury* territory — premium lifestyle, not sports.
- Does not compete with traditional sports drinks
- Does not emphasize explicit performance
- Perceived more as an object of desire than a supplement
- Sits between functional wellness and luxury status

**Slogan:** *Hydration with intention*

**Variations:** "Essential, refined, daily" · "The luxury of simplicity"

---

## Target audience

Men and women **25 to 45 years old**, high purchasing power or aspirational premium, who:
- Value aesthetics, design, and sophisticated brands
- Practice wellness in a balanced way
- Identify with quiet luxury and contemporary lifestyle
- Choose carefully what they consume and how they present themselves

**Key insight:** they buy lifestyle symbols, not just products.

---

## Brand personality

**Is:** Elegant · Calm · Confident · Exclusive · Minimalist

**Is not:** Loud · Too popular · Technical · Aggressive · Sporty

---

## Tone of voice

### Guidelines
- Short and refined communication
- Simple yet sophisticated language
- Avoid exaggerations and explicit promises
- Prioritize sensation, ritual, and lifestyle
- Quiet luxury — never showy or loud

### Practical examples

| Avoid | Use instead |
|-------|-------------|
| "High performance and muscle recovery" | "Balance and clarity for your day" |
| "Maximum protein per serving" | "Refined nutrition for your routine" |
| "Fuel for intense training" | "The essential, elevated" |
| "Proven results" | "Intention in every gesture" |
| "Turbo recovery" | "Silence. Clarity. Consistency." |

### Content contexts
Sophisticated minimalist environments, marble and glass elements, premium urban lifestyle, controlled lighting (low-key or soft light), water as sensory element (reflections, texture, condensation). Modern apartments, elegant routines, slow mornings.

---

## Visual identity

**Concept:** Luxury minimalism inspired by high-end brands and editorial aesthetics.

**Creative direction:** The brand must transmit exclusivity, control, elegance, and visual silence. Avoid information overload, attention-grabbing elements, sporty aesthetics, and mass-market visuals.

**Photography:** Low-key or soft light · Sophisticated minimalist environments · Marble, glass, metal elements · Premium lifestyle · Water as sensory element

**Layout:** Generous negative space · Clear hierarchy · Minimal text · Clean and balanced composition

---

## Design system — UI implementation

This section is the source of truth for all UI work — backoffice, React components, Tailwind config, and Stitch designs.

### Color palette (hex values)

| Token | Hex | Role |
|-------|-----|------|
| `pure-white` | `#FFFFFF` | Cards, modals, input backgrounds |
| `soft-white` | `#F8F6F3` | Page background, warm surfaces |
| `warm-white` | `#F0EDE8` | Alternate rows, subtle panels |
| `light-gray` | `#E8E5E0` | Borders, dividers, input borders |
| `mid-gray` | `#B0ADA8` | Muted borders, disabled, placeholder |
| `gray` | `#6B6868` | Secondary text, captions, icons |
| `charcoal` | `#3A3838` | Secondary headings, nav inactive |
| `deep-black` | `#111110` | Text primary, active nav, headings |
| `gold` | `#C9A84C` | Accent only — CTA, active states, key highlights |
| `gold-light` | `#F5EDD6` | Gold badge backgrounds, subtle highlights |
| `gold-subtle` | `#E8D5A0` | Gold borders, dividers with accent |

**Gold rule:** Use gold sparingly and strategically. Never as a background. Only for primary CTAs, active navigation states, key status indicators, and subtle accents. When in doubt, use deep-black instead.

**Forbidden colors:** No blues, greens, reds, or any vibrant colors in UI. The palette is black, white, gray, and gold only.

### Typography

- **Display font:** Cormorant Garamond (serif, editorial) — page titles, hero text, brand moments
- **Body font:** DM Sans (sans-serif, clean) — all UI text, tables, forms, labels
- **Weights used:** 300 (light display), 400 (body), 500 (labels/buttons)
- **Never use weight 600 or 700** — too heavy, loses elegance
- **Mono:** DM Mono (codes, IDs, SKUs)

| Style | Font | Size | Weight | Notes |
|-------|------|------|--------|-------|
| Display H1 | Cormorant Garamond | 32px | 300 | Letter-spacing 0.04em, editorial |
| H1 | DM Sans | 22px | 300 | Letter-spacing -0.01em |
| H2 | DM Sans | 16px | 500 | Section headers |
| H3 | DM Sans | 14px | 500 | Card titles |
| Body | DM Sans | 14px | 400 | Line-height 1.6 |
| Small | DM Sans | 13px | 400 | Table cells |
| Label | DM Sans | 10px | 500 | Uppercase, letter-spacing 0.12em |
| Code | DM Mono | 12px | 400 | IDs, SKUs |

### Spacing and layout

- Border radius: `4px` (inputs, badges) — sharper than typical, more luxury feel
- Card radius: `8px`
- Modal radius: `8px`
- Content padding: `40px` (page), `24px` (card), `12px 16px` (input)
- Table row height: `52px` — generous for premium feel
- Sidebar width: `256px` (expanded), `72px` (collapsed)
- Modal width: `560px`
- Slide-over width: `520px`

### Borders and shadows

- **No drop shadows anywhere** — borders only, always
- Default border: `1px solid #E8E5E0` (light-gray)
- Subtle border: `1px solid #F0EDE8` (warm-white)
- Gold accent border: `1px solid #E8D5A0` (gold-subtle)
- Focus ring: `1.5px solid #C9A84C` (gold)

### Status badges

All badges: `4px` radius, 10px uppercase text, weight 500, letter-spacing 0.08em

| Status | Background | Text color |
|--------|-----------|------------|
| Active / Approved / OK | `#F5EDD6` | `#8A6820` |
| Warning / Pending | `#F5F0E8` | `#6B6868` |
| Error / Critical / Rejected | `#F5F0F0` | `#8A3030` |
| Draft / Inactive | `#F0EDE8` | `#B0ADA8` |
| In Transit / Processing | `#F8F6F3` | `#3A3838` |

### Tailwind config (extend)

```js
colors: {
  'we-pure-white':  '#FFFFFF',
  'we-soft-white':  '#F8F6F3',
  'we-warm-white':  '#F0EDE8',
  'we-light-gray':  '#E8E5E0',
  'we-mid-gray':    '#B0ADA8',
  'we-gray':        '#6B6868',
  'we-charcoal':    '#3A3838',
  'we-black':       '#111110',
  'we-gold':        '#C9A84C',
  'we-gold-light':  '#F5EDD6',
  'we-gold-subtle': '#E8D5A0',
},
fontFamily: {
  display: ['Cormorant Garamond', 'serif'],
  sans:    ['DM Sans', 'sans-serif'],
  mono:    ['DM Mono', 'monospace'],
},
borderRadius: {
  'sm': '4px',
  DEFAULT: '4px',
  'md': '8px',
  'lg': '8px',
},
```

### Backoffice — module identity

| Module | Sidebar icon accent | Surface | Key accent |
|--------|-------------------|---------|-----------|
| Dashboard | gold | soft-white | gold KPI values |
| Finance | gold | pure-white | gold positive numbers |
| Sales & CRM | charcoal | soft-white | gold active pipeline stage |
| Marketing | charcoal | warm-white | gold active campaign |
| Supply Chain | mid-gray | warm-white | gold low stock alert |
| HR | charcoal | soft-white | — |
| Settings | mid-gray | pure-white | — |

### Global UI patterns

**Primary button:** Deep black bg, soft-white text, 4px radius, DM Sans 13px weight 500, 10px 24px padding. Hover: charcoal bg.
**Secondary button:** Transparent bg, deep-black border + text, same sizing. Hover: warm-white bg.
**Gold CTA:** Gold bg `#C9A84C`, deep-black text — use only for primary actions per screen (max 1).
**Destructive button:** `#8A3030` color, white text — only in confirm delete modals.

**Input fields:** Pure white bg, light-gray border, 4px radius, 14px text, 44px height. Focus: gold border 1.5px.

**Tables:** Soft-white header bg, pure-white rows alternating with warm-white, 1px light-gray row divider, 13px text, 52px rows.

**Sidebar:** Soft-white bg, deep-black text. Active: deep-black bg, soft-white text, gold left border 2px. Hover: warm-white bg.

**Icons:** Lucide React — 16px inline, 20px nav, 24px decorative. Color: mid-gray default, charcoal hover, deep-black active.

**Toasts:** Bottom-right, 360px, pure-white bg, 1px light-gray border, colored left border 3px, auto-dismiss 5s.

---

## Product architecture

Main line — flavored water with a touch of protein (269ml):
- Naming convention: sophisticated, understated (e.g., Noir Citrus, Pure Mineral, Soft Bergamot)
- Current SKUs (demo): WE-001 · WE-002 · WE-003
- Future strategy: flavors named after sensorial/editorial references, not fruits
- Packaging: matte finish, gold details, minimal label

Sales models:
- Unit (e-commerce, select point of sale)
- Weekly premium packs
- Monthly subscription
- Limited editions

---

## Sales channels and B2B

**D2C:**
- Own website (e-commerce)
- Instagram Shop
- TikTok Shop
- WhatsApp Business

**B2B — ideal client profile (quiet luxury alignment):**
- Premium pilates and yoga studios
- High-end cafés and specialty coffee
- Natural and premium health stores
- Luxury wellness spas and spaces
- Premium gyms (not bodybuilding)
- Curated lifestyle events and pop-ups

**Note for lead_generation:** search for premium, curated establishments. Avoid mass-market gyms, fast food adjacent, or anything that conflicts with the quiet luxury positioning.

---

## Business KPIs

| KPI | Responsible agent | Backoffice location |
|-----|------------------|---------------------|
| Repurchase rate | revenue_consolidator | Finance → Revenue |
| CAC | revenue_consolidator | Finance → Revenue |
| Average ticket | order_tracker | Finance → Revenue |
| Gross margin | cogs_tracker + pl_report | Finance → P&L |
| E-commerce conversion | order_tracker | Finance → Revenue |
| Sell-out by channel | revenue_consolidator | Finance → Revenue |
| Active B2B points | order_tracker | Sales → Orders |
| Subscription retention | order_tracker | Sales → Orders |

**Early stage priority:** perceived value, repurchase rate, and B2B premium account acquisition.

---

## Brand pillars

1. **Sophistication** — discreet elegance at every touchpoint
2. **Intention** — conscious daily choices
3. **Discretion** — quiet luxury, without ostentation
4. **Aesthetics** — minimalist and refined beauty
5. **Consistency** — continuous premium experience

---

## Brand manifesto

*Water Ever exists for those who understand that true luxury lies in simplicity. For those who value silence, intention, and balance. For those who carefully choose what they consume, how they live, and how they present themselves to the world.*

*Water Ever is functional hydration for a generation that needs to prove nothing — only live with clarity, consistency, and elegance.*

---

## Competitive differentiation

| Axis | Water Ever position |
|------|-------------------|
| Aesthetics | Quiet luxury — black, white, gold, editorial |
| Message | Ritual, discretion, lifestyle symbol |
| Occasion | Elevated daily routine |
| Experience | Premium packaging, curated flavors |
| Brand | Exclusive, calm, understated confidence |

---

## Risks and mitigation

| Risk | Mitigation |
|------|-----------|
| Appearing similar to competitors | Strong quiet luxury aesthetic — black/gold differentiation |
| High price without perceived value | Premium packaging, exclusive distribution, editorial communication |
| Low repurchase | Monthly subscription, limited editions |
| Regulatory complexity | Experienced copacker partner |
| Inventory and expiry | Active Supply Chain agents |
