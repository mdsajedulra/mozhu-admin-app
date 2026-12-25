export const C = {
  bg: '#F8F5EF',
  card: '#FFFFFF',
  ink: '#1C1C1A',
  muted: '#77736B',
  faint: '#A9A398',
  line: '#ECE6DA',
  soft: '#F3EEE4',
  red: '#B3261E',
  redSoft: '#FBECEB',
  green: '#2F6B4F',
  greenSoft: '#E8F3EC',
  gold: '#B7831F',
  goldSoft: '#FBF3E1',
  blue: '#2457A6',
  blueSoft: '#EAF0FA',
  wa: '#1F9D55',
};

export const R = { sm: 10, md: 14, lg: 18, xl: 24 };

export const shadow = {
  shadowColor: '#1C1C1A',
  shadowOpacity: 0.06,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};

/** Colour pair for an order status. */
export function statusTone(status: string): { fg: string; bg: string } {
  switch (status) {
    case 'confirmed':
    case 'completed':
    case 'printed':
      return { fg: C.green, bg: C.greenSoft };
    case 'cancelled':
    case 'failed':
    case 'refunded':
    case 'unreachable':
    case 'cancelled_apppend':
      return { fg: C.red, bg: C.redSoft };
    case 'call-later':
    case 'rescheduled':
    case 'on-hold':
    case 'pending':
    case 'payment_pending':
      return { fg: C.gold, bg: C.goldSoft };
    case 'courier_sent':
    case 'courier_pending':
    case 'partial_delivered':
      return { fg: C.blue, bg: C.blueSoft };
    default:
      return { fg: C.ink, bg: C.soft };
  }
}
