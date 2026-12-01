import React from 'react';
import type { AttendanceRecord, City, Zone, Ward, User } from '../../types';
import { CommissionerAttendance } from '../commissioner/CommissionerAttendance';

interface AttendanceAnalyticsPageProps {
  city: City;
  attendance: AttendanceRecord[];
  zones: Zone[];
  wards: Ward[];
  users: User[];
  currentUser: User;
  onOpenUploadModal: () => void;
  canUpload: boolean;
}

/** Every role uses the complete server summary and received-date denominator. */
export const AttendanceAnalyticsPage: React.FC<AttendanceAnalyticsPageProps> = ({city,zones,wards,onOpenUploadModal,canUpload}) =>
  <CommissionerAttendance city={city} zones={zones} wards={wards} onUpload={canUpload?onOpenUploadModal:undefined}/>;