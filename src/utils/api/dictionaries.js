import { apiAddress, getToken } from "./api.js";

const dictionaryApi = (table) => {
  const route = `${apiAddress}/${table}`;

  const send = async (url, method = "GET", body) => {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
      body: body && JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error((await res.json()).message);
    }

    return res;
  };

  return {
    list: async () => (await send(`${route}?order=name`)).json(),
    add: (record) => send(route, "POST", record),
    update: (id, changes) => send(`${route}?id=eq.${id}`, "PATCH", changes),
    remove: (id) => send(`${route}?id=eq.${id}`, "DELETE"),
  };
};

export const vehicleModelsApi = dictionaryApi("vehicle_models");
export const staffApi = dictionaryApi("staff");
export const sparePartsApi = dictionaryApi("spare_parts");

export const dictionaries = [
  { key: "vehicle_models", title: "Модели ТС", api: vehicleModelsApi },
  { key: "staff", title: "Персонал", api: staffApi },
  { key: "spare_parts", title: "Запчасти", api: sparePartsApi },
];
