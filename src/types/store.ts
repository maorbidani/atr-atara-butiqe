export type CategoryId =
  | 'anniversary'
  | 'birthday'
  | 'newborn'
  | 'brit'
  | 'barmitzvah'
  | 'wedding';

export interface Category {
  id: CategoryId;
  name: string;
  name_en?: string;
  subtitle: string;
  subtitle_en?: string;
  iconName: 'Heart' | 'Cake' | 'Baby' | 'Sparkles' | 'Crown' | 'Gem';
}

export interface ReadyPackage {
  id: string;
  name: string;
  name_en?: string;
  description: string;
  description_en?: string;
  price: number;
  categoryId: CategoryId;
  image: string;
  inStock: boolean;
}

export type BuilderComponentType = 'box' | 'balloon' | 'addon';

export interface BuilderComponent {
  id: string;
  name: string;
  name_en?: string;
  type: BuilderComponentType;
  price: number;
  image: string;
  inStock: boolean;
  layerPosition?:
    | 'center-left'
    | 'center-right'
    | 'front-left'
    | 'front-right'
    | 'top-inside-left'
    | 'top-inside-right';
  balloonTextColor?: string;
}

export interface ShippingOption {
  id: string;
  name: string;
  name_en?: string;
  price: number;
  deliveryDaysText: string;
  deliveryDaysText_en?: string;
}

export interface StoreSettings {
  businessName: string;
  tagline: string;
  logoUrl: string;
  heroBannerUrl: string;
  whatsappNumber: string;
  adminPassword: string;
}

export interface CustomBuildDetails {
  boxId: string;
  boxName: string;
  boxName_en?: string;
  boxPrice: number;
  balloonId: string;
  balloonName: string;
  balloonName_en?: string;
  balloonPrice: number;
  balloonText: string;
  addons: { id: string; name: string; name_en?: string; price: number }[];
  greetingCard: string;
}

export interface CartItem {
  cartItemId: string;
  kind: 'ready' | 'custom';
  title: string;
  title_en?: string;
  unitPrice: number;
  quantity: number;
  image: string;
  readyPackageId?: string;
  customDetails?: CustomBuildDetails;
}

export interface StoreState {
  packages: ReadyPackage[];
  builderComponents: BuilderComponent[];
  shippingOptions: ShippingOption[];
  settings: StoreSettings;
  orders?: OrderRecord[];
}

export type OrderStatus = 'new' | 'preparing' | 'ready_or_shipped' | 'completed';

export interface OrderRecord {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  ordererName: string;
  ordererPhone: string;
  customerEmail?: string;
  recipientName?: string;
  recipientPhone?: string;
  shippingName: string;
  shippingDaysText?: string;
  shippingPrice?: number;
  address?: string;
  postalCode?: string;
  buildingDetails?: string;
  notes?: string;
  paymentMethod?: 'card' | 'bit';
  items: CartItem[];
  subtotal?: number;
  total: number;
  deliveryConfirmToken?: string;
  smsSentAt?: string;
  deliveryConfirmedAt?: string;
}
