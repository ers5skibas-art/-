import { apiAddress, getToken } from "./api.js";

const vehiclesRoute = apiAddress + "/vehicles";
const vehicleFields =
  "id,plate_number,mileage,fuel_norm_per_100km,maintenance_interval,last_maintenance_km,on_maintenance,model_id,staff_id,vehicle_models(id,name),staff(id,name)";

export const getVehicles = async ({
  page = 1,
  amount = 10,
  sort = { field: "id", direction: "asc" },
  filters = {},
} = {}) => {
  const params = new URLSearchParams({
    select: vehicleFields,
    order: `${sort.field}.${sort.direction},id.asc`,
    limit: amount,
    offset: (page - 1) * amount,
  });

  if (filters.plate_number) {
    params.set("plate_number", `ilike.*${filters.plate_number}*`);
  }

  if (filters.model) {
    params.set("model_id", `eq.${filters.model}`);
  }

  if (filters.staff) {
    params.set("staff_id", `eq.${filters.staff}`);
  }

  if (filters.on_maintenance !== undefined && filters.on_maintenance !== "") {
    params.set("on_maintenance", `eq.${filters.on_maintenance}`);
  }

  const res = await fetch(`${vehiclesRoute}?${params}`, {
    headers: { Authorization: `Bearer ${getToken()}`, Prefer: "count=exact" },
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }

  const total = Number(res.headers.get("Content-Range").split("/")[1]);

  return { items: await res.json(), total };
};

export const getVehicle = async (id) => {
  const params = new URLSearchParams({ id: `eq.${id}`, select: vehicleFields });

  const res = await fetch(`${vehiclesRoute}?${params}`, { headers: { Authorization: `Bearer ${getToken()}` } });

  if (!res.ok) {
    throw new Error(await res.text());
  }

  const [vehicle] = await res.json();

  return vehicle;
};

export const deleteVehicle = async (id) => {
  const res = await fetch(`${vehiclesRoute}?id=eq.${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${getToken()}` },
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }
};

const vehiclePayload = ({
  model_id,
  staff_id,
  plate_number,
  mileage,
  fuel_norm_per_100km,
  maintenance_interval,
  last_maintenance_km,
  on_maintenance,
}) => ({
  model_id: Number(model_id),
  staff_id: Number(staff_id),
  plate_number: plate_number.trim().toUpperCase(),
  mileage: Number(mileage ?? 0),
  fuel_norm_per_100km: Number(fuel_norm_per_100km),
  maintenance_interval: Number(maintenance_interval ?? 10000),
  last_maintenance_km: Number(last_maintenance_km ?? 0),
  on_maintenance: Boolean(on_maintenance),
});

export const addVehicle = async (vehicle) => {
  const res = await fetch(vehiclesRoute, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
    body: JSON.stringify(vehiclePayload(vehicle)),
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }
};

export const updateVehicle = async (id, vehicle) => {
  const res = await fetch(`${vehiclesRoute}?id=eq.${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
    body: JSON.stringify(vehiclePayload(vehicle)),
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }
};

export const validateVehicleData = (vehicle) => {
  const errors = {};
  const plate = (vehicle.plate_number ?? "").trim();

  if (!plate) {
    errors["plate_number"] = ["Государственный номер должен быть заполнен"];
  } else if (plate.length > 20) {
    errors["plate_number"] = ["Государственный номер слишком длинный (>20)"];
  }

  if (!vehicle.model_id) {
    errors["model_id"] = ["Модель ТС должна быть выбрана"];
  }

  if (!vehicle.staff_id) {
    errors["staff_id"] = ["Закрепленный сотрудник должен быть выбран"];
  }

  if (vehicle.mileage === "" || vehicle.mileage === undefined || Number(vehicle.mileage) < 0) {
    errors["mileage"] = ["Пробег не может быть отрицательным"];
  }

  if (!vehicle.fuel_norm_per_100km || Number(vehicle.fuel_norm_per_100km) <= 0) {
    errors["fuel_norm_per_100km"] = ["Норма расхода топлива должна быть больше 0"];
  }

  if (!vehicle.maintenance_interval || Number(vehicle.maintenance_interval) <= 0) {
    errors["maintenance_interval"] = ["Интервал ТО должен быть больше 0"];
  }

  if (
    vehicle.last_maintenance_km === "" ||
    vehicle.last_maintenance_km === undefined ||
    Number(vehicle.last_maintenance_km) < 0
  ) {
    errors["last_maintenance_km"] = ["Пробег последнего ТО не может быть отрицательным"];
  }

  return errors;
};
