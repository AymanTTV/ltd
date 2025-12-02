// src/hooks/useCustomerFilters.ts
import { useState, useMemo } from 'react'
import { Customer, Status, Gender } from '../types/customer' // ✅ IMPORT GENDER

export const STATUSES: Status[] = [
  'ACTIVE',
  'SUSPENDED',
  'INEED',
  'DICEASED',
  'COMMITTEE',
  'UNDER REVIEW',
  'AWAY',
]

export function useCustomerFilters(customers: Customer[]) {
  const [searchQuery, setSearchQuery] = useState('')
  const [filterExpired, setFilterExpired] = useState(false)
  const [filterSoonExpiring, setFilterSoonExpiring] = useState(false)
  const [ageRange, setAgeRange] = useState<[number, number] | null>(null)
  const [filterGender, setFilterGender] = useState<Gender | ''>('') // ✅ NEW: Gender state
  const [filterOriginalRegion, setFilterOriginalRegion] = useState<string>('')
  const [filterStatus, setFilterStatus] = useState<Status | ''>('')
  const [approvalFilter, setApprovalFilter] = useState<'all' | 'pending' | 'rejected'>('all');
  const [filterUnassigned, setFilterUnassigned] = useState(false);

  const filteredCustomers = useMemo(() => {
    const now = new Date()
    const soon = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)

    return customers.filter(c => {
      // 1) full-text search
      if (searchQuery) {
        const q = searchQuery.toLowerCase()
        const fullName = String(c.fullName).toLowerCase()
        const nickname = String(c.nickname ?? '').toLowerCase()
        const mobile   = String(c.mobile ?? '').toLowerCase()
        const email    = String(c.email ?? '').toLowerCase()
        const badge    = String(c.badgeNumber ?? '').toLowerCase()

        const match =
          fullName.includes(q) ||
          nickname.includes(q) ||
          mobile.includes(q) ||
          email.includes(q) ||
          badge.includes(q)

        if (!match) return false
      }

      // 2) bill expiry filters
      if (filterExpired && !(c.billExpiry && c.billExpiry < now)) return false
      if (filterSoonExpiring && !(c.billExpiry && c.billExpiry > now && c.billExpiry <= soon)) return false

      // 3) age range
      if (ageRange) {
        const age = Math.floor((Date.now() - c.dateOfBirth.getTime()) / (1000 * 60 * 60 * 24 * 365))
        if (age < ageRange[0] || age > ageRange[1]) return false
      }
      
      // 4) gender & region
      if (filterGender && c.gender !== filterGender) return false // ✅ NEW: Gender filter logic
      if (filterOriginalRegion && c.originalRegion !== filterOriginalRegion) return false

      // 5) status
      if (filterStatus && c.status !== filterStatus) return false

      // 6) approval filters
      if (approvalFilter === 'pending' && !c.pendingApproval) return false
      if (approvalFilter === 'rejected' && (c.pendingApproval || !c.pendingUpdates || Object.keys(c.pendingUpdates).length === 0)) return false

      // 7) Unassigned filter
      if (filterUnassigned && c.badgeNumber) return false

      return true
    })
  }, [
    customers,
    searchQuery,
    filterExpired,
    filterSoonExpiring,
    ageRange,
    filterGender, // ✅ NEW: Add to dependency array
    filterOriginalRegion,
    filterStatus,
    approvalFilter,
    filterUnassigned,
  ])

  return {
    searchQuery,
    setSearchQuery,
    filterExpired,
    setFilterExpired,
    filterSoonExpiring,
    setFilterSoonExpiring,
    ageRange,
    setAgeRange,
    filterGender, // ✅ NEW: Return state
    setFilterGender, // ✅ NEW: Return setter
    filterOriginalRegion,
    setFilterOriginalRegion,
    filterStatus,
    setFilterStatus,
    approvalFilter,
    setApprovalFilter,
    filterUnassigned,
    setFilterUnassigned,
    filteredCustomers,
  }
}