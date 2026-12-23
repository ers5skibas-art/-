import "./styles.css";

import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";

import { removeToken } from "../../utils/api/api.js";
import { getMe } from "../../utils/api/me.js";
import Button from "../Button/Button.jsx";

const Header = ({ title }) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [me, setMe] = useState(null);

  useEffect(() => {
    getMe().then(setMe);
  }, []);

  const onExit = () => {
    removeToken();
    navigate("/login");
  };

  return (
    <>
      <div className="header-container">
        <div className="header-left">
          <h1>{title}</h1>
          <nav className="nav-menu">
            <Button onClick={() => navigate("/")} type={pathname === "/" ? "warning" : "secondary"}>
              Автотранспорт
            </Button>
            <Button onClick={() => navigate("/waybills")} type={pathname === "/waybills" ? "warning" : "secondary"}>
              Путевые листы
            </Button>
            <Button
              onClick={() => navigate("/maintenance")}
              type={pathname === "/maintenance" ? "warning" : "secondary"}
            >
              Регламентные работы (ТО)
            </Button>
          </nav>
        </div>

        <div className="user-panel">
          <div className="user-login">
            <div>
              Текущий клиент: {me?.login} {me?.name}
            </div>
            <div>Роль: {me?.roleName}</div>
          </div>
          <div className="panel-buttons">
            {me?.isAdmin && (
              <Button onClick={() => navigate("/admin")} type={pathname === "/admin" ? "warning" : "secondary"}>
                Администрирование
              </Button>
            )}
            <Button onClick={onExit} type="secondary">
              Выйти
            </Button>
          </div>
        </div>
      </div>
    </>
  );
};

export default Header;
