import { apiAddress, getToken } from "./api.js";

const waybillsRoute = apiAddress + "/waybills";
const waybillFields =
  "id,work_date,distance_km,fuel_issued,fuel_spent,route_info,vehicle_id,staff_id,vehicles(id,plate_number,mileage,fuel_norm_per_100km),staff(id,name)";

export const getWaybills = async ({ page = 1, amount = 10, filters = {} } = {}) => {
  const params = new URLSearchParams({
    select: waybillFields,
    order: "work_date.desc,id.desc",
    limit: amount,
    offset: (page - 1) * amount,
  });

  if (filters.vehicle_id) {
    params.set("vehicle_id", `eq.${filters.vehicle_id}`);
  }

  if (filters.work_date) {
    params.set("work_date", `eq.${filters.work_date}`);
  }

  const res = await fetch(`${waybillsRoute}?${params}`, {
    headers: { Authorization: `Bearer ${getToken()}`, Prefer: "count=exact" },
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }

  const total = Number(res.headers.get("Content-Range").split("/")[1]);

  return { items: await res.json(), total };
};

export const addWaybill = async (waybill, currentVehicleMileage) => {
  const payload = {
    vehicle_id: Number(waybill.vehicle_id),
    staff_id: Number(waybill.staff_id),
    work_date: waybill.work_date,
    distance_km: Number(waybill.distance_km),
    fuel_issued: Number(waybill.fuel_issued),
    fuel_spent: Number(waybill.fuel_spent),
    route_info: waybill.route_info.trim(),
  };

  const res = await fetch(waybillsRoute, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.message || "Ошибка при сохранении путевого листа");
  }

  if (currentVehicleMileage !== undefined) {
    await fetch(`${apiAddress}/vehicles?id=eq.${payload.vehicle_id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({ mileage: Number(currentVehicleMileage) + payload.distance_km }),
    });
  }
};

export const deleteWaybill = async (id) => {
  const res = await fetch(`${waybillsRoute}?id=eq.${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${getToken()}` },
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }
};
