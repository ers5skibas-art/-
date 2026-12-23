import "../../components/EditPanel/styles.css";
import "../../components/SelectTable/styles.css";
import "./styles.css";

import { useCallback, useEffect, useState } from "react";

import Button from "../../components/Button/Button.jsx";
import Card from "../../components/Card/Card.jsx";
import Modal from "../../components/Modal/Modal.jsx";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import StudentForm from "../../components/StudentForm/StudentForm.jsx";
import {
  addVehicle,
  deleteVehicle,
  getVehicles,
  updateVehicle,
  validateVehicleData,
} from "../../utils/api/vehicles.js";
import StudentFilters from "./StudentFilters.jsx";

const pageSizes = [10, 20, 50];

const columns = [
  { key: "plate_number", title: "Госномер" },
  { key: "vehicle_models(name)", title: "Модель ТС" },
  { key: "staff(name)", title: "Закрепленный сотрудник" },
  { key: "mileage", title: "Пробег, км" },
  { key: "fuel_norm_per_100km", title: "Норма топлива, л/100км" },
  { key: "last_maintenance_km", title: "Последнее ТО / Интервал" },
  { key: "on_maintenance", title: "Статус" },
];

const IndexPage = () => {
  const [page, setPage] = useState(1);
  const [amount, setAmount] = useState(pageSizes[0]);
  const [sort, setSort] = useState({ field: "id", direction: "asc" });
  const [filters, setFilters] = useState({});
  const [studentList, setStudentList] = useState({ items: [], total: 0 });

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newStudent, setNewStudent] = useState({});
  const [addErrors, setAddErrors] = useState({});
  const [addError, setAddError] = useState("");

  const [editVehicle, setEditVehicle] = useState(null);
  const [editErrors, setEditErrors] = useState({});
  const [editError, setEditError] = useState("");

  const updateStudentList = useCallback(() => {
    getVehicles({ page, amount, sort, filters }).then((data) => {
      setStudentList(data);
    });
  }, [page, amount, sort, filters]);

  useEffect(() => {
    void updateStudentList();
  }, [updateStudentList]);

  const openAddDialog = () => {
    setNewStudent({ mileage: 0, maintenance_interval: 10000, last_maintenance_km: 0, on_maintenance: false });
    setAddErrors({});
    setAddError("");
    setIsAddOpen(true);
  };

  const closeAddDialog = () => setIsAddOpen(false);

  const changeNewStudent = (key, value) => {
    setNewStudent((prev) => ({ ...prev, [key]: value }));
  };

  const saveNewStudent = () => {
    const validation = validateVehicleData(newStudent);

    if (Object.keys(validation).length) {
      setAddErrors(validation);
      return;
    }

    setAddErrors({});
    setAddError("");
    addVehicle(newStudent)
      .then(() => {
        closeAddDialog();
        updateStudentList();
      })
      .catch((e) => setAddError(e.message));
  };

  const openEditDialog = (vehicle) => {
    setEditVehicle({
      ...vehicle,
      model_id: vehicle.vehicle_models?.id ?? vehicle.model_id,
      staff_id: vehicle.staff?.id ?? vehicle.staff_id,
    });
    setEditErrors({});
    setEditError("");
  };

  const closeEditDialog = () => setEditVehicle(null);

  const changeEditVehicle = (key, value) => {
    setEditVehicle((prev) => ({ ...prev, [key]: value }));
  };

  const saveEditVehicle = () => {
    const validation = validateVehicleData(editVehicle);

    if (Object.keys(validation).length) {
      setEditErrors(validation);
      return;
    }

    setEditErrors({});
    setEditError("");
    updateVehicle(editVehicle.id, editVehicle)
      .then(() => {
        closeEditDialog();
        updateStudentList();
      })
      .catch((e) => setEditError(e.message));
  };

  const deleteEditVehicle = () => {
    setEditError("");
    deleteVehicle(editVehicle.id)
      .then(() => {
        closeEditDialog();
        updateStudentList();
      })
      .catch((e) => setEditError(e.message));
  };

  const pages = Math.max(1, Math.ceil(studentList.total / amount));
  const pageNumbers = Array.from({ length: pages }, (_, i) => i + 1);

  const toggleSort = (field) => {
    setSort((prev) => ({ field, direction: prev.field === field && prev.direction === "asc" ? "desc" : "asc" }));
    setPage(1);
  };

  return (
    <>
      <PageLayout title="Система управления автопарком">
        <div className="main-table">
          <Card>
            <div className="table-title">
              <h3>Автотранспорт предприятия</h3>
              <Button type="secondary" onClick={openAddDialog}>
                + Добавить ТС
              </Button>
            </div>
            <StudentFilters
              onApply={(newFilters) => {
                setFilters(newFilters);
                setPage(1);
              }}
            />
            <table className="item-table">
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th key={col.key} className="sortable" onClick={() => toggleSort(col.key)}>
                      {col.title} {sort.field === col.key && (sort.direction === "asc" ? "↑" : "↓")}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {studentList.items.map((v) => {
                  const nextTo = v.last_maintenance_km + v.maintenance_interval;
                  const needTo = v.mileage >= nextTo;

                  return (
                    <tr key={v.id} onClick={() => openEditDialog(v)} className="clickable-row">
                      <td>
                        <span className="plate-link">{v.plate_number}</span>
                      </td>
                      <td>{v.vehicle_models?.name}</td>
                      <td>{v.staff?.name}</td>
                      <td>{v.mileage}</td>
                      <td>{v.fuel_norm_per_100km}</td>
                      <td>
                        {v.last_maintenance_km} / {v.maintenance_interval} км
                        {needTo && !v.on_maintenance ? " (Требуется ТО!)" : ""}
                      </td>
                      <td>{v.on_maintenance ? "На ТО" : "В работе"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="table-footer">
              <select
                value={amount}
                onChange={(e) => {
                  setAmount(Number(e.target.value));
                  setPage(1);
                }}
              >
                {pageSizes.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <Button type="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>
                ‹
              </Button>
              {pageNumbers.map((n) => (
                <Button key={n} type={n === page ? "primary" : "secondary"} onClick={() => setPage(n)}>
                  {n}
                </Button>
              ))}
              <Button type="secondary" disabled={page === pages} onClick={() => setPage(page + 1)}>
                ›
              </Button>
            </div>
          </Card>
        </div>

        <div className="edit-section">
          <Card>
            <h3>Памятка по работе</h3>
            <div className="help-guide">
              <div className="help-item">
                <strong>Добавление ТС</strong>
                <p>Нажмите «+ Добавить ТС» над таблицей, заполните параметры автомобиля и нажмите «Сохранить».</p>
              </div>
              <div className="help-item">
                <strong>Редактирование и удаление</strong>
                <p>
                  Нажмите на госномер или строку нужного ТС в таблице — откроется окно с его текущими данными для
                  изменения или удаления.
                </p>
              </div>
              <div className="help-item">
                <strong>Поиск и фильтры</strong>
                <p>
                  Укажите госномер сверху или выберите модель, водителя и статус в ряду ниже, затем нажмите «Применить
                  фильтры». Для сброса очистите поля и примените снова.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </PageLayout>

      {isAddOpen && (
        <Modal title="Новое транспортное средство" onClose={closeAddDialog}>
          <StudentForm student={newStudent} errors={addErrors} onChange={changeNewStudent} />
          {addError && <p className="save-error">{addError}</p>}
          <div className="edit-buttons-section">
            <Button type="secondary" onClick={closeAddDialog}>
              Отмена
            </Button>
            <Button type="success" onClick={saveNewStudent}>
              Сохранить
            </Button>
          </div>
        </Modal>
      )}

      {editVehicle && (
        <Modal title={`Редактирование ТС (${editVehicle.plate_number})`} onClose={closeEditDialog}>
          <StudentForm student={editVehicle} errors={editErrors} onChange={changeEditVehicle} />
          {editError && <p className="save-error">{editError}</p>}
          <div className="edit-buttons-section">
            <Button type="secondary" onClick={closeEditDialog}>
              Отмена
            </Button>
            <Button type="danger" onClick={deleteEditVehicle}>
              Удалить
            </Button>
            <Button type="success" onClick={saveEditVehicle}>
              Сохранить
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
};

export default IndexPage;
