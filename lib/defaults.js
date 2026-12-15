export const DEFAULT_SETTINGS = {
  business: {
    tradeName: 'Sangama Traders', legalName: 'Sakthi Manoj R', proprietor: 'Sakthi Manoj R', constitution: 'Proprietorship',
    address1: '4/357, Patchai Amman Kovil Street', address2: 'Near OM Sakthi Temple', city: 'Walajapet', district: 'Ranipet',
    state: 'Tamil Nadu', pin: '632513', country: 'India',
  },
  reg: { gstin: '33SQAPS9936K1ZT', udyam: 'UDYAM-TN-35-0058322', iec: '', lutArn: '', lutDate: '', rex: '' },
  bank: {
    accountName: 'Sangama Traders', bank: 'Union Bank of India', branch: 'Anandhalai',
    address: 'Plot No 31, Sholingur Road, Anandhalai Panchayat, Walajah Taluk',
    account: '345421010000132', accountType: 'Current', ifsc: 'UBIN0934542', swift: '',
  },
  contact: { carePhone: '+91 93633 03024', careEmail: 'sangamatraders.21@gmail.com', udyamPhone: '8015810364', udyamEmail: 'sakthimanojr.10@gmail.com', use: 'care' },
  defaults: {
    currency: 'USD', incoterm: 'FOB', invoicePrefix: 'SANG', paymentTerms: '50% advance, 50% against copy of Bill of Lading',
    terms: [
      'Price offered is {incoterm} {port}.',
      'Quotation valid for 7 days from the date of this proforma invoice.',
      'Payment terms: {payment}.',
      'Packing as described above.',
      'Consignee is liable for all additional costs / demurrage at the port if the cargo is allowed to remain beyond the free period.',
    ].join('\n'),
  },
  images: {},
};

export function merge(base, over) {
  const out = Array.isArray(base) ? [...base] : { ...base };
  for (const k of Object.keys(over || {})) {
    if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && base[k] && typeof base[k] === 'object') out[k] = merge(base[k], over[k]);
    else if (over[k] !== undefined) out[k] = over[k];
  }
  return out;
}
