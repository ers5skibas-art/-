import "../../components/EditPanel/styles.css";
import "../../components/SelectTable/styles.css";
import "../IndexPage/styles.css";

import { useCallback, useEffect, useState } from "react";

import Button from "../../components/Button/Button.jsx";
import Card from "../../components/Card/Card.jsx";
import Label from "../../components/Label/Label.jsx";
import Modal from "../../components/Modal/Modal.jsx";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import { sparePartsApi } from "../../utils/api/dictionaries.js";
import { addMaintenanceRecord, deleteMaintenanceRecord, getMaintenanceRecords } from "../../utils/api/maintenance.js";
import { getVehicles } from "../../utils/api/vehicles.js";

const todayStr = () => new Date().toISOString().slice(0, 10);

const MaintenancePage = () => {
  const [page, setPage] = useState(1);
  const amount = 10;
  const [list, setList] = useState({ items: [], total: 0 });
  const [vehicles, setVehicles] = useState([]);
  const [parts, setParts] = useState([]);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState({});
  const [error, setError] = useState("");

  const loadAll = useCallback(() => {
    getMaintenanceRecords({ page, amount }).then(setList);
    getVehicles({ page: 1, amount: 100 }).then((d) => setVehicles(d.items));
    sparePartsApi.list().then(setParts);
  }, [page, amount]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openModal = () => {
    setForm({
      vehicle_id: "",
      part_id: "",
      work_date: todayStr(),
      mileage_at_to: "",
      description: "",
      parts_used: 1,
      keep_on_maintenance: false,
    });
    setError("");
    setIsAddOpen(true);
  };

  const handleVehicleSelect = (vehicleId) => {
    const v = vehicles.find((item) => item.id === Number(vehicleId));
    setForm((prev) => ({ ...prev, vehicle_id: vehicleId, mileage_at_to: v ? v.mileage : "" }));
  };

  const handleSave = () => {
    if (!form.vehicle_id || !form.work_date || !form.description.trim()) {
      setError("Выберите ТС, дату и укажите описание выполненных работ");
      return;
    }

    const selectedPart = parts.find((p) => p.id === Number(form.part_id));

    if (selectedPart && Number(form.parts_used) > selectedPart.quantity) {
      setError(`Недостаточно запчастей на складе (доступно: ${selectedPart.quantity} шт.)`);
      return;
    }

    setError("");
    addMaintenanceRecord(form, selectedPart?.quantity)
      .then(() => {
        setIsAddOpen(false);
        loadAll();
      })
      .catch((e) => setError(e.message));
  };

  const pages = Math.max(1, Math.ceil(list.total / amount));
  return (
    <>
      <PageLayout title="Система управления автопарком">
        <div className="main-table">
          <Card>
            <div className="table-title">
              <h3>План регламентных работ (ТО) по пробегу</h3>
            </div>
            <table className="item-table">
              <thead>
                <tr>
                  <th>Госномер</th>
                  <th>Модель ТС</th>
                  <th>Текущий пробег</th>
                  <th>Плановое ТО на пробеге</th>
                  <th>Остаток до ТО</th>
                  <th>Текущий статус</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((v) => {
                  const targetKm = v.last_maintenance_km + v.maintenance_interval;
                  const diff = targetKm - v.mileage;

                  return (
                    <tr key={v.id}>
                      <td>{v.plate_number}</td>
                      <td>{v.vehicle_models?.name}</td>
                      <td>{v.mileage} км</td>
                      <td>{targetKm} км</td>
                      <td>{diff <= 0 ? `Просрочено на ${Math.abs(diff)} км!` : `${diff} км`}</td>
                      <td>{v.on_maintenance ? "На ТО" : diff <= 1000 ? "Требуется ТО" : "Исправно"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>

          <div style={{ height: "20px" }} />

          <Card>
            <div className="table-title">
              <h3>Журнал выполненных работ и расхода запчастей</h3>
              <Button type="secondary" onClick={openModal}>
                + Записать ТО
              </Button>
            </div>

            <table className="item-table">
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Госномер ТС</th>
                  <th>Пробег при ТО</th>
                  <th>Описание работ</th>
                  <th>Использованная запчасть</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {list.items.map((r) => (
                  <tr key={r.id}>
                    <td>{r.work_date}</td>
                    <td>{r.vehicles?.plate_number}</td>
                    <td>{r.mileage_at_to} км</td>
                    <td>{r.description}</td>
                    <td>{r.spare_parts ? `${r.spare_parts.name} (${r.parts_used} шт.)` : "Без запчастей"}</td>
                    <td>
                      <Button type="danger" onClick={() => deleteMaintenanceRecord(r.id).then(loadAll)}>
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
            <h3>Памятка по ТО и складу</h3>
            <div className="help-guide">
              <div className="help-item">
                <strong>Планирование по пробегу</strong>
                <p>
                  Верхняя таблица автоматически рассчитывает остаток километров до следующего ТО для каждого автомобиля.
                </p>
              </div>
              <div className="help-item">
                <strong>Списание запчастей</strong>
                <p>
                  При добавлении записи о ТО выбранное количество деталей автоматически вычитается из остатков на
                  складе.
                </p>
              </div>
              <div className="help-item">
                <strong>Сброс интервала</strong>
                <p>После проведения ТО пробег последнего обслуживания обновляется до текущего значения.</p>
              </div>
            </div>
          </Card>
        </div>
      </PageLayout>

      {isAddOpen && (
        <Modal title="Запись о проведении ТО" onClose={() => setIsAddOpen(false)}>
          <div className="student-form-container">
            <Label text="Транспортное средство" />
            <select value={form.vehicle_id} onChange={(e) => handleVehicleSelect(e.target.value)}>
              <option value="">Выберите ТС</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.plate_number} — {v.vehicle_models?.name} (пробег: {v.mileage} км)
                </option>
              ))}
            </select>

            <Label text="Дата проведения работ" />
            <input
              type="date"
              value={form.work_date}
              onChange={(e) => setForm((p) => ({ ...p, work_date: e.target.value }))}
            />

            <Label text="Пробег на момент ТО, км" />
            <input
              type="number"
              value={form.mileage_at_to}
              onChange={(e) => setForm((p) => ({ ...p, mileage_at_to: e.target.value }))}
            />

            <Label text="Описание выполненных работ" />
            <input
              type="text"
              placeholder="Замена масла и масляного фильтра"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />

            <Label text="Использованная запчасть со склада (необязательно)" />
            <select value={form.part_id} onChange={(e) => setForm((p) => ({ ...p, part_id: e.target.value }))}>
              <option value="">Без списания запчастей</option>
              {parts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (в наличии: {p.quantity} шт.)
                </option>
              ))}
            </select>

            {form.part_id && (
              <>
                <Label text="Количество использованных запчастей, шт." />
                <input
                  type="number"
                  min="1"
                  value={form.parts_used}
                  onChange={(e) => setForm((p) => ({ ...p, parts_used: e.target.value }))}
                />
              </>
            )}

            <label style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "6px" }}>
              <input
                type="checkbox"
                checked={Boolean(form.keep_on_maintenance)}
                onChange={(e) => setForm((p) => ({ ...p, keep_on_maintenance: e.target.checked }))}
              />
              Оставить ТС на регламентных работах (не выпускать в рейс)
            </label>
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

export default MaintenancePage;
