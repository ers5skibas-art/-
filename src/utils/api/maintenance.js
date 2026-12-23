import { apiAddress, getToken } from "./api.js";

const maintRoute = apiAddress + "/maintenance_records";
const maintFields =
  "id,work_date,mileage_at_to,description,parts_used,vehicle_id,part_id,vehicles(id,plate_number),spare_parts(id,name,quantity)";

export const getMaintenanceRecords = async ({ page = 1, amount = 10, filters = {} } = {}) => {
  const params = new URLSearchParams({
    select: maintFields,
    order: "work_date.desc,id.desc",
    limit: amount,
    offset: (page - 1) * amount,
  });

  if (filters.vehicle_id) {
    params.set("vehicle_id", `eq.${filters.vehicle_id}`);
  }

  const res = await fetch(`${maintRoute}?${params}`, {
    headers: { Authorization: `Bearer ${getToken()}`, Prefer: "count=exact" },
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }

  const total = Number(res.headers.get("Content-Range").split("/")[1]);

  return { items: await res.json(), total };
};

export const addMaintenanceRecord = async (record, partCurrentQty) => {
  const payload = {
    vehicle_id: Number(record.vehicle_id),
    part_id: record.part_id ? Number(record.part_id) : null,
    work_date: record.work_date,
    mileage_at_to: Number(record.mileage_at_to),
    description: record.description.trim(),
    parts_used: record.part_id ? Number(record.parts_used || 0) : 0,
  };

  const res = await fetch(maintRoute, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.message || "Ошибка при записи регламентных работ");
  }

  await fetch(`${apiAddress}/vehicles?id=eq.${payload.vehicle_id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
    body: JSON.stringify({
      last_maintenance_km: payload.mileage_at_to,
      on_maintenance: Boolean(record.keep_on_maintenance),
    }),
  });

  if (payload.part_id && payload.parts_used > 0 && partCurrentQty !== undefined) {
    const newQty = Math.max(0, Number(partCurrentQty) - payload.parts_used);
    await fetch(`${apiAddress}/spare_parts?id=eq.${payload.part_id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({ quantity: newQty }),
    });
  }
};

export const deleteMaintenanceRecord = async (id) => {
  const res = await fetch(`${maintRoute}?id=eq.${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${getToken()}` },
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }
};
