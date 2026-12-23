import "./styles.css";

import { useEffect, useState } from "react";

import EditPanel from "../../components/EditPanel/EditPanel.jsx";
import StudentForm from "../../components/StudentForm/StudentForm.jsx";
import { deleteVehicle, getVehicle, updateVehicle, validateVehicleData } from "../../utils/api/vehicles.js";

const EditStudent = ({ studentId, onUpdate }) => {
  const [loaded, setLoaded] = useState({ id: null, student: null });
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (!studentId) {
      return;
    }

    let actual = true;

    getVehicle(studentId).then((data) => {
      if (actual) {
        setLoaded({
          id: studentId,
          student: {
            ...data,
            model_id: data.vehicle_models?.id ?? data.model_id,
            staff_id: data.staff?.id ?? data.staff_id,
          },
        });
        setErrors({});
      }
    });

    return () => {
      actual = false;
    };
  }, [studentId]);

  const currentStudent = loaded.id === studentId ? loaded.student : null;

  const changeStudent = (key, value) => {
    setLoaded((prev) => ({ ...prev, student: { ...prev.student, [key]: value } }));
  };

  const saveStudentHandler = () => {
    const validation = validateVehicleData(currentStudent);

    if (Object.keys(validation).length) {
      setErrors(validation);
      return;
    }

    setErrors({});
    setSaveError("");
    updateVehicle(currentStudent.id, currentStudent)
      .then(() => onUpdate())
      .catch((e) => setSaveError(e.message));
  };

  const deleteStudentHandler = async (id) => {
    setSaveError("");
    deleteVehicle(id)
      .then(() => onUpdate())
      .catch((e) => setSaveError(e.message));
  };

  return (
    <div className="edit-section">
      {currentStudent && (
        <EditPanel
          title="Редактирование ТС"
          error={saveError}
          onSave={saveStudentHandler}
          onDelete={() => deleteStudentHandler(studentId)}
        >
          <StudentForm student={currentStudent} errors={errors} onChange={changeStudent} />
        </EditPanel>
      )}
    </div>
  );
};

export default EditStudent;
