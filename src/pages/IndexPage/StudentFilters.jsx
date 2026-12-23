import { useEffect, useState } from "react";

import "./styles.css";

import Button from "../../components/Button/Button.jsx";
import { staffApi, vehicleModelsApi } from "../../utils/api/dictionaries.js";

const emptyFilters = { plate_number: "", model: "", staff: "", on_maintenance: "" };

const StudentFilters = ({ onApply }) => {
  const [models, setModels] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [draft, setDraft] = useState(emptyFilters);

  useEffect(() => {
    vehicleModelsApi.list().then(setModels);
    staffApi.list().then(setStaffList);
  }, []);

  const setField = (field) => (e) => setDraft((prev) => ({ ...prev, [field]: e.target.value }));

  return (
    <div className="table-filters">
      <div className="table-inputs">
        <div className="name-search">
          <input placeholder="Госномер" value={draft.plate_number} onChange={setField("plate_number")} />
        </div>
        <div className="group-select">
          <select value={draft.model} onChange={setField("model")}>
            <option value="">Все модели</option>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
        <div className="group-select">
          <select value={draft.staff} onChange={setField("staff")}>
            <option value="">Весь персонал</option>
            {staffList.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="group-select">
          <select value={draft.on_maintenance} onChange={setField("on_maintenance")}>
            <option value="">Все статусы</option>
            <option value="false">В работе</option>
            <option value="true">На ТО</option>
          </select>
        </div>
      </div>
      <Button type="secondary" onClick={() => onApply(draft)}>
        Применить фильтры
      </Button>
    </div>
  );
};

export default StudentFilters;
