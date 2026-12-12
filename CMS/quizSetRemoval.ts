// Reuse the accepted archive policy; immutable revisions and results stay intact.
export function confirmQuizSetRemoval(title: string, unsaved = false, classroom = true): boolean {
  return window.confirm(
    `Xóa bộ câu hỏi “${title}” khỏi danh sách đang sử dụng?\n\n` +
      'Học sinh sẽ không mở được lượt chơi mới từ bộ này. Các phiên bản đã phát hành và lịch sử kết quả được giữ lại.' +
      (classroom
        ? '\nLượt luyện tập đang chơi cũng ngừng nhận câu trả lời mới; các câu đã nộp vẫn được giữ.'
        : '\nCác bài giáo trình dùng bộ này sẽ tạm không mở được lượt mới. Lượt giáo trình đã bắt đầu vẫn dùng phiên bản đã lưu.') +
      (unsaved ? '\n\nNhững thay đổi chưa lưu trong bộ này sẽ bị bỏ.' : ''),
  );
}

export const quizSetRemovedNotice =
  'Đã xóa bộ khỏi danh sách đang sử dụng. Lịch sử học tập được giữ lại.';
