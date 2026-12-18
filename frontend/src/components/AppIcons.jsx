import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Banknote,
  Bell,
  Building2,
  CalendarDays,
  ChartColumn,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Clock,
  DatabaseBackup,
  DoorClosed,
  DoorOpen,
  Download,
  Eye,
  EyeOff,
  FileCheck,
  Grid2X2,
  History,
  House,
  IndianRupee,
  Info,
  Landmark,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Receipt,
  ReceiptText,
  RefreshCw,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  TriangleAlert,
  UserRound,
  UserRoundCheck,
  UserRoundPlus,
  UsersRound,
  Wallet,
  Wrench,
  X,
  Zap,
} from 'lucide-react';

/**
 * Vasatiq Enterprise SaaS Icon Design System
 * Consistent Lucide outline iconography, strokeWeight 1.8–2.0,
 * default slate (#64748B), interactive blue (#2563EB), brand navy (#172D52).
 */
export const ICON_COLORS = {
  default: '#64748B',
  active: '#2563EB',
  brand: '#172D52',
  muted: '#94A3B8',
  success: '#16A34A',
  warning: '#D97706',
  danger: '#DC2626',
};

export const ICON_STROKE = 1.9;

export const APP_ICONS = {
  // Bottom Navigation
  home: House,
  rooms: DoorOpen,
  tenants: UsersRound,
  bills: ReceiptText,
  maintenance: Wrench,
  more: Grid2X2,

  // Dashboard
  property: Building2,
  collection: Wallet,
  outstanding: TriangleAlert,
  occupiedRoom: DoorOpen,
  vacantRoom: DoorClosed,
  electricity: Zap,
  financialActivity: ChartNoAxesCombined,
  payment: Banknote,
  pendingAction: Clock,

  // Rooms
  room: DoorOpen,
  occupied: UserRoundCheck,
  vacant: DoorClosed,
  rent: IndianRupee,

  // Tenants
  tenantProfile: UserRound,
  onboarding: UserRoundPlus,
  contact: Phone,
  agreement: FileCheck,
  search: Search,

  // Bills
  invoice: ReceiptText,
  paymentWallet: Wallet,
  paid: CircleCheck,
  overdue: CircleAlert,
  history: History,
  calendar: CalendarDays,

  // Maintenance & Expenses
  expenses: Receipt,
  cashFlow: ChartColumn,
  edit: Pencil,
  delete: Trash2,

  // More & Settings
  settings: Settings2,
  billingSettings: SlidersHorizontal,
  paymentAccount: Landmark,
  whatsapp: MessageCircle,
  backup: DatabaseBackup,
  security: ShieldCheck,
  logout: LogOut,

  // Standard UI Controls
  back: ArrowLeft,
  arrowRight: ArrowRight,
  switchProperty: ArrowUpDown,
  bell: Bell,
  check: Check,
  chevronDown: ChevronDown,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  download: Download,
  eye: Eye,
  eyeOff: EyeOff,
  info: Info,
  lock: Lock,
  mail: Mail,
  mapPin: MapPin,
  add: Plus,
  refresh: RefreshCw,
  send: Send,
  smartphone: Smartphone,
  close: X,
};

export function AppIcon({
  name,
  size = 18,
  strokeWidth = ICON_STROKE,
  color,
  active = false,
  className = '',
  style,
  ...props
}) {
  const IconComponent = APP_ICONS[name];
  if (!IconComponent) return null;

  const resolvedColor = color ?? (active ? ICON_COLORS.active : undefined);

  return (
    <IconComponent
      size={size}
      strokeWidth={strokeWidth}
      color={resolvedColor}
      className={className}
      style={style}
      aria-hidden="true"
      {...props}
    />
  );
}

const TILE_TONES = {
  neutral: { bg: '#F8FAFC', border: '#E2E8F0', color: '#64748B' },
  active: { bg: '#EFF6FF', border: '#DBEAFE', color: '#2563EB' },
  brand: { bg: '#F1F5F9', border: '#CBD5E1', color: '#172D52' },
  success: { bg: '#F8FAFC', border: '#BBF7D0', color: '#16A34A' },
  warning: { bg: '#F8FAFC', border: '#FDE68A', color: '#D97706' },
  danger: { bg: '#F8FAFC', border: '#FECACA', color: '#DC2626' },
};

/**
 * Subtle, restrained neutral icon container for structural hierarchy.
 * Avoids loud pastel boxes behind ordinary UI icons.
 */
export function IconTile({
  name,
  tone = 'neutral',
  boxSize = 34,
  iconSize = 18,
  radius = 10,
  style = {},
}) {
  const palette = TILE_TONES[tone] || TILE_TONES.neutral;

  return (
    <span
      aria-hidden="true"
      style={{
        width: boxSize,
        height: boxSize,
        borderRadius: radius,
        backgroundColor: palette.bg,
        border: `1px solid ${palette.border}`,
        color: palette.color,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        ...style,
      }}
    >
      <AppIcon name={name} size={iconSize} strokeWidth={ICON_STROKE} color={palette.color} />
    </span>
  );
}
