import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-main">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <Link to="/" className="footer-logo">
                <span>🎓</span> LearnHub
              </Link>
              <p>Студенттерге сапалы курстар арқылы дағдыларын дамытуға көмектесетін заманауи онлайн оқыту платформасы.</p>
            </div>

            <div className="footer-col">
              <h4>Платформа</h4>
              <ul>
                <li><Link to="/courses">Курстарды шолу</Link></li>
                <li><Link to="/register">Бастау</Link></li>
                <li><Link to="/login">Кіру</Link></li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Рөлдер</h4>
              <ul>
                <li><Link to="/student">Студент панелі</Link></li>
                <li><Link to="/teacher">Мұғалім панелі</Link></li>
                <li><Link to="/admin">Әкімші панелі</Link></li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Тіркелгі</h4>
              <ul>
                <li><Link to="/profile">Менің профилім</Link></li>
                <li><Link to="/student">Менің курстарым</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container">
          <p>© {new Date().getFullYear()} LearnHub. All rights reserved.</p>
          <p className="footer-tech">Built with React &amp; MongoDB</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
