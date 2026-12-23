import "../../components/EditPanel/styles.css";
import "../../components/SelectTable/styles.css";
import "../IndexPage/styles.css";

import { useCallback, useEffect, useState } from "react";

import Button from "../../components/Button/Button.jsx";
import Card from "../../components/Card/Card.jsx";
import Label from "../../components/Label/Label.jsx";
import Modal from "../../components/Modal/Modal.jsx";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import { staffApi } from "../../utils/api/dictionaries.js";
import { getVehicles } from "../../utils/api/vehicles.js";
import { addWaybill, deleteWaybill, getWaybills } from "../../utils/api/waybills.js";

const todayStr = () => new Date().toISOString().slice(0, 10);

const WaybillsPage = () => {
  const [page, setPage] = useState(1);
  const amount = 10;
  const [filters, setFilters] = useState({ vehicle_id: "", work_date: "" });
  const [draftFilters, setDraftFilters] = useState({ vehicle_id: "", work_date: "" });
  const [list, setList] = useState({ items: [], total: 0 });

  const [vehicles, setVehicles] = useState([]);
  const [staffList, setStaffList] = useState([]);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState({});
  const [error, setError] = useState("");

  const loadData = useCallback(() => {
    getWaybills({ page, amount, filters }).then(setList);
  }, [page, amount, filters]);

  useEffect(() => {
    void loadData();
    getVehicles({ page: 1, amount: 100 }).then((d) => setVehicles(d.items));
    staffApi.list().then(setStaffList);
  }, [loadData]);

  const openModal = () => {
    setForm({
      vehicle_id: "",
      staff_id: "",
      work_date: todayStr(),
      distance_km: "",
      fuel_issued: "",
      fuel_spent: "",
      route_info: "",
    });
    setError("");
    setIsAddOpen(true);
  };

  const handleVehicleChange = (vehicleId) => {
    const selected = vehicles.find((v) => v.id === Number(vehicleId));
    const norm = selected ? Number(selected.fuel_norm_per_100km) : 0;
    const dist = Number(form.distance_km || 0);
    const calcSpent = dist > 0 && norm > 0 ? ((dist * norm) / 100).toFixed(2) : "";

    setForm((prev) => ({
      ...prev,
      vehicle_id: vehicleId,
      staff_id: selected?.staff_id ?? prev.staff_id,
      fuel_spent: calcSpent,
    }));
  };

  const handleDistanceChange = (distanceVal) => {
    const selected = vehicles.find((v) => v.id === Number(form.vehicle_id));
    const norm = selected ? Number(selected.fuel_norm_per_100km) : 0;
    const dist = Number(distanceVal || 0);
    const calcSpent = dist > 0 && norm > 0 ? ((dist * norm) / 100).toFixed(2) : form.fuel_spent;

    setForm((prev) => ({ ...prev, distance_km: distanceVal, fuel_spent: calcSpent }));
  };

  const handleSave = () => {
    if (!form.vehicle_id || !form.staff_id || !form.work_date || Number(form.distance_km) <= 0 || !form.route_info) {
      setError("Заполните все обязательные поля (ТС, водитель, дата, пробег > 0 и маршрут)");
      return;
    }

    const selected = vehicles.find((v) => v.id === Number(form.vehicle_id));
    setError("");

    addWaybill(form, selected?.mileage)
      .then(() => {
        setIsAddOpen(false);
        loadData();
        return getVehicles({ page: 1, amount: 100 });
      })
      .then((d) => setVehicles(d.items))
      .catch((e) => setError(e.message));
  };

  const handleDelete = (id) => {
    deleteWaybill(id).then(() => loadData());
  };

  const pages = Math.max(1, Math.ceil(list.total / amount));
  const selectedVehicle = vehicles.find((v) => v.id === Number(form.vehicle_id));

  return (
    <>
      <PageLayout title="Система управления автопарком">
        <div className="main-table">
          <Card>
            <div className="table-title">
              <h3>Путевые листы и учёт топлива</h3>
              <Button type="secondary" onClick={openModal}>
                + Оформить путевой лист
              </Button>
            </div>

            <div className="table-filters">
              <div className="table-inputs">
                <div className="group-select">
                  <select
                    value={draftFilters.vehicle_id}
                    onChange={(e) => setDraftFilters((p) => ({ ...p, vehicle_id: e.target.value }))}
                  >
                    <option value="">Все ТС</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.plate_number} ({v.vehicle_models?.name})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="group-select">
                  <input
                    type="date"
                    value={draftFilters.work_date}
                    onChange={(e) => setDraftFilters((p) => ({ ...p, work_date: e.target.value }))}
                  />
                </div>
              </div>
              <Button
                type="secondary"
                onClick={() => {
                  setFilters(draftFilters);
                  setPage(1);
                }}
              >
                Применить фильтры
              </Button>
            </div>

            <table className="item-table">
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Госномер ТС</th>
                  <th>Водитель</th>
                  <th>Маршрут</th>
                  <th>Пробег за день, км</th>
                  <th>Выдано / Расход, л</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {list.items.map((w) => (
                  <tr key={w.id}>
                    <td>{w.work_date}</td>
                    <td>{w.vehicles?.plate_number}</td>
                    <td>{w.staff?.name}</td>
                    <td>{w.route_info}</td>
                    <td>{w.distance_km}</td>
                    <td>
                      {w.fuel_issued} / {w.fuel_spent} л
                    </td>
                    <td>
                      <Button type="danger" onClick={() => handleDelete(w.id)}>
                        Удалить
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="table-footer">
              <Button type="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>
                ‹
              </Button>
              <span>
                Страница {page} из {pages}
              </span>
              <Button type="secondary" disabled={page === pages} onClick={() => setPage(page + 1)}>
                ›
              </Button>
            </div>
          </Card>
        </div>

        <div className="edit-section">
          <Card>
            <h3>Памятка по путевым листам</h3>
            <div className="help-guide">
              <div className="help-item">
                <strong>Контроль ТО</strong>
                <p>
                  Оформить путевой лист можно только на исправный автомобиль. Если ТС находится на ТО, база данных
                  заблокирует выезд.
                </p>
              </div>
              <div className="help-item">
                <strong>Авторасчёт топлива</strong>
                <p>
                  При вводе пробега за смену система автоматически рассчитывает нормативный расход топлива исходя из
                  нормы ТС на 100 км.
                </p>
              </div>
              <div className="help-item">
                <strong>Обновление пробега</strong>
                <p>После сохранения путевого листа общий пробег автомобиля в базе увеличивается автоматически.</p>
              </div>
            </div>
          </Card>
        </div>
      </PageLayout>

      {isAddOpen && (
        <Modal title="Новый путевой лист" onClose={() => setIsAddOpen(false)}>
          <div className="student-form-container">
            <Label text="Транспортное средство" />
            <select value={form.vehicle_id} onChange={(e) => handleVehicleChange(e.target.value)}>
              <option value="">Выберите ТС</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.plate_number} — {v.vehicle_models?.name} {v.on_maintenance ? "(На ТО!)" : ""}
                </option>
              ))}
            </select>

            <Label text="Водитель" />
            <select value={form.staff_id} onChange={(e) => setForm((p) => ({ ...p, staff_id: e.target.value }))}>
              <option value="">Выберите водителя</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <Label text="Рабочий день (дата)" />
            <input
              type="date"
              value={form.work_date}
              onChange={(e) => setForm((p) => ({ ...p, work_date: e.target.value }))}
            />

            <Label text="Пробег за день, км" />
            <input
              type="number"
              placeholder="150"
              value={form.distance_km}
              onChange={(e) => handleDistanceChange(e.target.value)}
            />

            <Label text="Выдано топлива, л" />
            <input
              type="number"
              step="0.1"
              placeholder="30"
              value={form.fuel_issued}
              onChange={(e) => setForm((p) => ({ ...p, fuel_issued: e.target.value }))}
            />

            <Label
              text={`Израсходовано топлива, л ${selectedVehicle ? `(норма: ${selectedVehicle.fuel_norm_per_100km} л/100км)` : ""}`}
            />
            <input
              type="number"
              step="0.01"
              value={form.fuel_spent}
              onChange={(e) => setForm((p) => ({ ...p, fuel_spent: e.target.value }))}
            />

            <Label text="Маршрут следования" />
            <input
              type="text"
              placeholder="Склад №1 — Объект Южный — База"
              value={form.route_info}
              onChange={(e) => setForm((p) => ({ ...p, route_info: e.target.value }))}
            />
          </div>

          {error && <p className="save-error">{error}</p>}

          <div className="edit-buttons-section">
            <Button type="secondary" onClick={() => setIsAddOpen(false)}>
              Отмена
            </Button>
            <Button type="success" onClick={handleSave}>
              Сохранить
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
};

export default WaybillsPage;
