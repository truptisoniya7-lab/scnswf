import type { PortalUser } from './api/portalApi'

export function getProfileRole(user: Pick<PortalUser, 'role' | 'systemRole'>) {
  const roles = [user.systemRole, user.role].map(role => role?.toLowerCase())
  if (roles.some(role => role === 'superadmin' || role === 'super_admin')) {
    return { label: 'Super Admin', description: 'Together, we lead the way to a healthier Odisha.', action: 'Open Admin Panel', href: '/admin' }
  }
  if (roles.some(role => ['staff', 'admin', 'content_editor', 'applications_reviewer'].includes(role || ''))) {
    return { label: 'Admin', description: 'Helping our people and programs make a lasting difference.', action: 'Open Admin Panel', href: '/admin' }
  }
  if (user.role === 'donor') {
    return { label: 'Donor', description: 'Your generosity brings healthcare closer to those who need it.', action: 'Make a Donation', href: '/donate' }
  }
  if (user.role === 'internship' || user.role === 'intern') {
    return { label: 'Intern', description: 'Learn, contribute, and grow with a healthier Odisha.', action: 'Explore Internships', href: '/internship' }
  }
  return { label: user.role === 'volunteer' ? 'Volunteer' : 'Member', description: 'Together for a healthier and brighter Odisha.', action: 'Explore More', href: '/programs' }
}
