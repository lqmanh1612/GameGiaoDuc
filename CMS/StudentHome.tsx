import React,{useEffect,useState} from 'react';
import './entry.css';
import {TeacherSettings} from './TeacherSettings';
import {PracticeHistory} from './PracticeHistory';

export function StudentHome({name,busy,error,logout,api,updated,passwordChanged}:{updated:(user:any)=>void;passwordChanged:()=>void;name:string;busy:boolean;error:string;logout:()=>void;api:(route:string,body?:unknown)=>Promise<any>}) {
 const [historyOpen,setHistoryOpen]=useState(location.hash==='#student/history');
 useEffect(()=>{const sync=()=>setHistoryOpen(location.hash==='#student/history');window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync);},[]);
 return <div className="entry-shell">
  <header className="entry-header"><a className="entry-brand" href="#student/home"><span aria-hidden="true">✦</span> tri thức<span className="entry-dot">.</span></a><nav aria-label="Tài khoản học sinh"><span>{name}</span><button className="entry-outline" disabled={busy} onClick={logout}>Đăng xuất</button></nav></header>
  <main className="student-home">
   <section className="student-welcome"><div><p className="entry-eyebrow">KHÔNG GIAN HỌC TẬP CỦA BẠN</p><h1>Hôm nay, bạn muốn<br/>khám phá điều gì?</h1><p className="entry-intro">Chọn học theo giáo trình hoặc luyện tập cùng bộ câu hỏi của lớp.</p></div><img src="/cms/entry-owl.svg" alt="Cú mèo cùng bạn khám phá kiến thức"/></section>
   {error&&<p className="entry-error" role="alert">{error}</p>}
   <section className="student-destinations" aria-label="Chọn khu vực học tập">
    <article><span className="student-icon" aria-hidden="true">01</span><p className="entry-eyebrow">HỌC THEO LỘ TRÌNH</p><h2>Giáo trình</h2><p>Khám phá các bài học do Admin xuất bản. Hoàn thành từng bài để mở bước tiếp theo trong hành trình.</p><a className="entry-primary" href="/game/">Vào giáo trình →</a></article>
    <article><span className="student-icon" aria-hidden="true">02</span><p className="entry-eyebrow">HỌC CÙNG LỚP CỦA BẠN</p><h2>Lớp của tôi</h2><p>Tham gia bằng mã lớp, chọn bộ câu hỏi giáo viên chia sẻ rồi tự chọn minigame để luyện tập.</p><a className="entry-primary" href="/practice/">Vào lớp của tôi →</a></article>
   </section>
   <p className="entry-hint">Mã lớp do giáo viên cung cấp. Bạn chỉ cần tham gia một lần để lớp xuất hiện trong danh sách.</p>
   <details className="card"><summary>Cài đặt tài khoản</summary><TeacherSettings api={api} updated={updated} passwordChanged={passwordChanged} logout={logout}/></details>
   <details className="card" open={historyOpen} onToggle={event=>setHistoryOpen(event.currentTarget.open)}><summary>Lịch sử Chơi tự chọn</summary><PracticeHistory api={api}/></details>
  </main>
  <footer className="entry-footer"><span>Tri thức · Mỗi ngày thêm một điều hay.</span><span>Trang chính học sinh</span></footer>
 </div>;
}
