import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิด'
    };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary] Caught UI error:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen w-full flex items-center justify-center p-4 bg-gradient-to-b from-[#2A1C15] via-[#3B261C] to-[#1F140E] text-[#FFFDF9]">
        <div className="w-full max-w-md rounded-[28px] p-6 border-2 border-[#FDE68A]/70 bg-[#2D1C14]/95 shadow-2xl text-center space-y-4">
          <div className="text-4xl">✨🪄</div>
          <h1 className="text-lg sm:text-xl font-black text-[#FEF08A]">
            โต๊ะเวทมนตร์สะดุดชั่วคราว
          </h1>
          <p className="text-xs sm:text-sm text-[#FDE68A]/85 leading-relaxed">
            ระบบตรวจพบข้อผิดพลาดฝั่งหน้าจอและป้องกันไม่ให้เกมค้างไว้แล้ว กดปุ่มด้านล่างเพื่อรีโหลดกลับเข้าโต๊ะเดิมได้ทันที
          </p>
          {this.state.message && (
            <div className="px-3 py-2 rounded-xl bg-black/35 border border-white/15 text-[11px] font-mono text-[#FCA5A5] break-words">
              {this.state.message}
            </div>
          )}
          <button
            type="button"
            onClick={this.handleReload}
            className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-[#D97706] via-[#F59E0B] to-[#D49A2A] border border-[#FEF08A] text-white font-black text-sm shadow-lg hover:brightness-110 active:scale-95 transition cursor-pointer"
          >
            รีโหลดกลับเข้าโต๊ะ
          </button>
        </div>
      </div>
    );
  }
}
