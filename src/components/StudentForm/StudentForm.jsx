import { useEffect, useId, useState } from "react";

import { staffApi, vehicleModelsApi } from "../../utils/api/dictionaries.js";
import Label from "../Label/Label.jsx";

import "./styles.css";

const StudentForm = ({ student, errors = {}, onChange }) => {
  const [models, setModels] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const formId = useId();

  useEffect(() => {
    vehicleModelsApi.list().then(setModels);
    staffApi.list().then(setStaffList);
  }, []);

  const setField = (key) => (e) => onChange(key, e.target.value);
  const errorText = (key) => errors[key]?.join(" ");
  const fieldId = (key) => `${formId}-${key}`;

  return (
    <div className="student-form-container">
      <Label htmlFor={fieldId("plate_number")} text="Государственный номер" errorText={errorText("plate_number")} />
      <input
        id={fieldId("plate_number")}
        type="text"
        placeholder="А123ВС174"
        value={student.plate_number ?? ""}
        onChange={setField("plate_number")}
      />

      <Label htmlFor={fieldId("model_id")} text="Модель ТС" errorText={errorText("model_id")} />
      <select
        id={fieldId("model_id")}
        value={student.model_id ?? ""}
        onChange={(e) => onChange("model_id", e.target.value ? Number(e.target.value) : "")}
      >
        <option value="">Не выбрано</option>
        {models.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>

      <Label htmlFor={fieldId("staff_id")} text="Закрепленный сотрудник" errorText={errorText("staff_id")} />
      <select
        id={fieldId("staff_id")}
        value={student.staff_id ?? ""}
        onChange={(e) => onChange("staff_id", e.target.value ? Number(e.target.value) : "")}
      >
        <option value="">Не выбрано</option>
        {staffList.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>

      <Label htmlFor={fieldId("mileage")} text="Текущий пробег, км" errorText={errorText("mileage")} />
      <input id={fieldId("mileage")} type="number" value={student.mileage ?? 0} onChange={setField("mileage")} />

      <Label
        htmlFor={fieldId("fuel_norm_per_100km")}
        text="Норма расхода топлива на 100 км, л"
        errorText={errorText("fuel_norm_per_100km")}
      />
      <input
        id={fieldId("fuel_norm_per_100km")}
        type="number"
        step="0.1"
        value={student.fuel_norm_per_100km ?? ""}
        onChange={setField("fuel_norm_per_100km")}
      />

      <Label
        htmlFor={fieldId("maintenance_interval")}
        text="Интервал ТО, км"
        errorText={errorText("maintenance_interval")}
      />
      <input
        id={fieldId("maintenance_interval")}
        type="number"
        value={student.maintenance_interval ?? 10000}
        onChange={setField("maintenance_interval")}
      />

      <Label
        htmlFor={fieldId("last_maintenance_km")}
        text="Пробег при последнем ТО, км"
        errorText={errorText("last_maintenance_km")}
      />
      <input
        id={fieldId("last_maintenance_km")}
        type="number"
        value={student.last_maintenance_km ?? 0}
        onChange={setField("last_maintenance_km")}
      />

      <Label htmlFor={fieldId("on_maintenance")} text="Статус обслуживания" errorText={errorText("on_maintenance")} />
      <label style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "4px" }}>
        <input
          id={fieldId("on_maintenance")}
          type="checkbox"
          checked={Boolean(student.on_maintenance)}
          onChange={(e) => onChange("on_maintenance", e.target.checked)}
        />
        Находится на регламентных работах (ТО)
      </label>
    </div>
  );
};

export default StudentForm;
