const samples = [
  {
    id: "vashi",
    name: "Vashi",
    address: "Sector 17, Vashi",
    pin: "400703",
    lat: 19.076,
    lng: 72.998,
    fee: 29,
  },
  {
    id: "nerul",
    name: "Nerul",
    address: "Sector 21, Nerul",
    pin: "400706",
    lat: 19.034,
    lng: 73.019,
    fee: 39,
  },
];
export const branches = JSON.parse(
  process.env.BRANCHES_JSON ||
    JSON.stringify(process.env.MODE === "demo" ? samples : []),
);
if (
  !branches.length ||
  branches[0].id !== "vashi" ||
  new Set(branches.map((x) => x.id)).size !== branches.length
)
  throw Error("Configure verified branches, starting with vashi");
for (const b of branches) {
  if (
    !/^[a-z][a-z0-9-]{1,30}$/.test(b.id) ||
    ![b.name, b.address].every(
      (x) => typeof x === "string" && /^[\p{L}\p{M}0-9 .,-]{2,120}$/u.test(x),
    ) ||
    !/^\d{6}$/.test(b.pin) ||
    typeof b.pin !== "string" ||
    ![b.lat, b.lng].every(Number.isFinite) ||
    Math.abs(b.lat) > 90 ||
    Math.abs(b.lng) > 180 ||
    !Number.isInteger(b.fee) ||
    b.fee < 0 ||
    b.fee > 999
  )
    throw Error("Invalid branch");
}
export const branchFor = (id) => branches.find((x) => x.id === id);
export const staff = JSON.parse(process.env.STAFF_JSON || "[]");
if (
  new Set([...staff.map((s) => s.key), process.env.ADMIN_KEY]).size !==
    staff.length + 1 ||
  new Set(staff.map((s) => s.name)).size !== staff.length
)
  throw Error("Duplicate staff");
for (const s of staff)
  if (
    !branchFor(s.branch) ||
    !["manager", "picker", "driver"].includes(s.role) ||
    typeof s.key !== "string" ||
    s.key.length < 32 ||
    !/^[a-z0-9_-]{2,32}$/i.test(s.name)
  )
    throw Error("Invalid staff configuration");
