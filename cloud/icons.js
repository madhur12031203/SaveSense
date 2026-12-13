const paths = {
  brand: '<path d="M6 3h11a2 2 0 0 1 2 2v16l-6.5-4-6.5 4V3Z"/><path d="m10 10 2 2 4-4"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4V3Z"/>',
  library: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16m4-11h4m-4 5h4"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  user: '<circle cx="12" cy="8" r="3"/><path d="M5 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  spark: '<path d="M12 2c.8 6 4 9.2 10 10-6 .8-9.2 4-10 10-.8-6-4-9.2-10-10 6-.8 9.2-4 10-10Z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  link: '<path d="M10 13a4 4 0 0 0 5.7.3l3.5-3.5a4 4 0 0 0-5.7-5.7l-2 2m2.5 4.9a4 4 0 0 0-5.7-.3l-3.5 3.5a4 4 0 0 0 5.7 5.7l2-2"/>',
  note: '<path d="M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h4"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="9" r="1.5"/><path d="m4 17 4-4 3 3 5-5 4 4"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v5h4m-9 5h6m-6 4h6"/>',
  diagonal: '<path d="M6 18 18 6M8 6h10v10"/>',
  list: '<path d="M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11"/>',
};

export function icon(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + paths[name] + '</svg>';
}
