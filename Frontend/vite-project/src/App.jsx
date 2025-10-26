import { Navigate, Route, Routes } from "react-router-dom";
import React from "react";
import Login from "./Pages/Login";
import Signup from "./Pages/Signup";
import Home from "./Pages/Home";
import ProfilePage from "./Pages/ProfilePage";
import HistoryPage from "./Pages/HistoryPage";







function App() {
    return (
        <div className="App">
            <Routes>
                <Route path='/' element={<Navigate to="/login" />} />
                <Route path='/login' element={<Login />} />
                <Route path='/signup' element={<Signup/>} />
                <Route path='/home' element={<Home />} />
                <Route path='/historypage' element={<HistoryPage />} />
                <Route path='/profilepage' element={<ProfilePage />} />
                

            </Routes>
        </div>
    );
}

export default App;
