export function formatLastSeen(dateInput, status) {
  if (status === 'online') return 'Online';
  if (!dateInput) return 'Offline';

  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return 'Offline';

  const now = new Date();
  const timeString = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // Reset hours to compare calendar days accurately
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const targetDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (targetDay.getTime() === today.getTime()) {
    return `Last seen Today at ${timeString}`;
  }

  if (targetDay.getTime() === yesterday.getTime()) {
    return `Last seen Yesterday at ${timeString}`;
  }

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const dayName = daysOfWeek[date.getDay()];
  const monthName = months[date.getMonth()];
  const dayNum = date.getDate().toString().padStart(2, '0');

  return `Last seen ${dayName}, ${monthName} ${dayNum} at ${timeString}`;
}
