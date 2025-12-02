// src/components/customers/CustomerDetails.tsx
import React from 'react';
import { Customer } from '../../types/customer';
import { format } from 'date-fns';

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: 'bg-green-100 text-green-800',
  SUSPENDED: 'bg-red-100 text-red-800',
  INEED: 'bg-yellow-100 text-yellow-800',
  DICEASED: 'bg-gray-200 text-gray-800',
  COMMITTEE: 'bg-blue-100 text-blue-800',
  'UNDER REVIEW': 'bg-purple-100 text-purple-800',
  AWAY: 'bg-indigo-100 text-indigo-800',
  KOL: 'bg-pink-100 text-pink-800',
};

interface Props {
  customer: Customer;
}

export default function CustomerDetails({ customer }: Props) {
  const joined = customer.joinedDate || customer.createdAt;

  return (
    <div className="space-y-6">
      {/* Header + Photo */}
      <div className="flex items-center space-x-4">
        {customer.photoUrl ? (
          <img
            src={customer.photoUrl}
            alt={`${customer.fullName} photo`}
            className="h-20 w-20 rounded-full object-cover border"
          />
        ) : (
          <div className="h-20 w-20 rounded-full bg-gray-200 flex items-center justify-center text-gray-500">
            No Photo
          </div>
        )}
        <h2 className="text-2xl font-bold">Member Details</h2>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <h3 className="form-label">Full Name</h3>
          <p>{customer.fullName}</p>
        </div>
        <div>
          <h3 className="form-label">Nickname</h3>
          <p>{customer.nickname || '—'}</p>
        </div>
        <div>
          <h3 className="form-label">Status</h3>
          <span
            className={`inline-block px-2 py-1 rounded-full text-xs font-semibold ${
              STATUS_COLORS[customer.status] ?? 'bg-gray-100 text-gray-800'
            }`}
          >
            {customer.status}
          </span>
        </div>

        {/* ❌ Removed Age (depends on Date of Birth) */}
        <div>
          <h3 className="form-label">Phone</h3>
          <p>
            <a href={`tel:${customer.mobile}`} className="text-primary underline">
              {customer.mobile}
            </a>
          </p>
        </div>
        <div>
          <h3 className="form-label">Email</h3>
          <p>
            <a href={`mailto:${customer.email}`} className="text-primary underline">
              {customer.email}
            </a>
          </p>
        </div>
        <div className="col-span-2">
          <h3 className="form-label">Address</h3>
          <p>{customer.address}</p>
        </div>

        {/* ❌ Removed Date of Birth */}
        <div>
          <h3 className="form-label">Joined</h3>
          <p>{joined ? format(joined, 'dd/MM/yyyy') : '—'}</p>
        </div>

        {/* ❌ Removed License Type */}
        <div>
          <h3 className="form-label">Original Region</h3>
          <p>{customer.originalRegion}</p>
        </div>
        <div>
              <h3 className="text-sm font-medium text-gray-500">Account Number</h3>
              <p className="mt-1">{customer.badgeNumber || 'N/A'}</p>
            </div>

        {/* ❌ Removed Bill Expiry */}
        {/* ❌ Removed Documents gallery (licenseFrontUrl, licenseBackUrl, billDocumentUrl) */}
        {customer.signature && (
          <div className="col-span-2">
            <h3 className="form-label">Member Signature</h3>
            <img
              src={customer.signature}
              alt="signature"
              className="h-24 w-48 object-contain border rounded-md"
            />
          </div>
        )}
      </div>
    </div>
  );
}
