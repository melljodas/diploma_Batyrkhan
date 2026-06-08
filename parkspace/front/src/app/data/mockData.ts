export interface SpotFeatures {
  type: string;
  height: string;
  security: string;
  entry: string;
}

export interface SpotReview {
  id?: string;
  author: string;
  rating?: number;
  date: string;
  body: string;
}

export interface ParkingSpot {
  id: string;
  address: string;
  distance: string;
  pricePerHour: number;
  ownerId: string;
  ownerName?: string;
  ownerAvatar?: string;
  rating: number;
  reviewCount: number;
  images: string[];
  description: string;
  rules: string[];
  features?: SpotFeatures;
  reviews?: SpotReview[];
  lat: number;
  lng: number;
  availability: {
    date: string;
    timeSlots: string[];
  }[];
}

export interface Booking {
  id: string;
  spotId: string;
  spotAddress: string;
  date: string;
  timeStart: string;
  timeEnd: string;
  totalPrice: number;
  status: 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  isOwner: boolean;
}
