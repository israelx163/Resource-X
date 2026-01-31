
import { Product } from './types';

export const INITIAL_PRODUCTS: Product[] = [
  { 
    id: 'prod1', 
    name: 'Bamboo Toothbrush', 
    description: '100% biodegradable handle with charcoal-infused soft bristles.', 
    price: 5000, 
    imageUrl: 'https://images.unsplash.com/photo-1559591937-e68214c993bc?q=80&w=600' 
  },
  { 
    id: 'prod2', 
    name: 'Glass Coffee Cup', 
    description: 'Heat-resistant borosilicate glass with a stylish silicone sleeve.', 
    price: 35000, 
    imageUrl: 'https://images.unsplash.com/photo-1544667500-272638874631?q=80&w=600' 
  },
  { 
    id: 'prod3', 
    name: 'Solar Power Bank', 
    description: '20,000mAh capacity with high-efficiency solar panels.', 
    price: 120000, 
    imageUrl: 'https://images.unsplash.com/photo-1617130639493-a4404499b39b?q=80&w=600' 
  },
  { 
    id: 'prod4', 
    name: 'Handwoven Tote Bag', 
    description: 'Made from organic cotton by local artisans in Kampala.', 
    price: 25000, 
    imageUrl: 'https://images.unsplash.com/photo-1591339102716-19985484b3c8?q=80&w=600' 
  },
  { 
    id: 'prod5', 
    name: 'Recycled Paper Journal', 
    description: '100 pages of high-quality, post-consumer recycled paper.', 
    price: 15000, 
    imageUrl: 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?q=80&w=600' 
  },
  { 
    id: 'prod6', 
    name: 'Beeswax Food Wraps', 
    description: 'Pack of 3 sustainable alternatives to plastic cling film.', 
    price: 45000, 
    imageUrl: 'https://images.unsplash.com/photo-1598124838120-c60f8b65275d?q=80&w=600' 
  },
  { 
    id: 'prod7', 
    name: 'Steel Water Bottle', 
    description: 'Double-walled vacuum insulation keeps drinks cold for 24h.', 
    price: 55000, 
    imageUrl: 'https://images.unsplash.com/photo-1523362628745-0c100150b504?q=80&w=600' 
  },
  { 
    id: 'prod8', 
    name: 'Compostable Phone Case', 
    description: 'Plant-based materials that fully break down in compost.', 
    price: 65000, 
    imageUrl: 'https://images.unsplash.com/photo-1605349439600-4749323c9327?q=80&w=600' 
  },
];

export const FORMAT_PRICE = (price: number) => `UGX ${price.toLocaleString()}`;
