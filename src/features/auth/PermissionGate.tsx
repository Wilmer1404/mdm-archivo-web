import type { ReactNode } from 'react';
import { useAuth } from './AuthContext';

interface PermissionGateProps {
  permission?: string;
  anyOf?: readonly string[];
  allOf?: readonly string[];
  fallback?: ReactNode;
  children: ReactNode;
}

export function PermissionGate({
  permission,
  anyOf,
  allOf,
  fallback = null,
  children,
}: PermissionGateProps) {
  const { hasPermission, hasAnyPermission, hasAllPermissions } = useAuth();

  let allowed = true;
  if (permission) {
    allowed = allowed && hasPermission(permission);
  }
  if (anyOf && anyOf.length > 0) {
    allowed = allowed && hasAnyPermission(anyOf);
  }
  if (allOf && allOf.length > 0) {
    allowed = allowed && hasAllPermissions(allOf);
  }

  return allowed ? <>{children}</> : <>{fallback}</>;
}
