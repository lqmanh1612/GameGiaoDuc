// Sample curriculum for exercising the existing official learning path.
// Each tuple: prompt, correct answer, three distractors, explanation.
export const curriculum={title:'Toán cơ bản – Hành trình 5 bài',unit:'Nền tảng Toán học',lessons:[
 {title:'LV1 · Cộng trừ trong phạm vi 20',questions:[
  ['7 + 5 bằng bao nhiêu?','12',['10','11','13'],'7 + 3 = 10; thêm 2 nữa được 12.'],
  ['15 − 6 bằng bao nhiêu?','9',['8','10','11'],'15 bớt 5 còn 10; bớt thêm 1 còn 9.'],
  ['8 + 4 bằng bao nhiêu?','12',['11','13','14'],'8 thêm 2 được 10; thêm 2 nữa được 12.'],
  ['18 − 9 bằng bao nhiêu?','9',['7','8','10'],'9 + 9 = 18, nên 18 − 9 = 9.'],
  ['Số còn thiếu trong 6 + □ = 14 là số nào?','8',['6','7','9'],'Lấy tổng 14 trừ số hạng 6 được 8.'],
  ['Lan có 9 bút chì, được tặng thêm 6 bút. Lan có tất cả bao nhiêu bút?','15 bút',['13 bút','14 bút','16 bút'],'9 + 6 = 15 bút chì.'],
  ['16 − 7 bằng bao nhiêu?','9',['8','10','11'],'16 bớt 6 còn 10; bớt thêm 1 còn 9.'],
  ['Số nào lớn nhất?','19',['12','15','17'],'So sánh các số: 19 lớn hơn 17, 15 và 12.'],
  ['10 + 3 − 5 bằng bao nhiêu?','8',['7','9','10'],'Tính từ trái sang phải: 10 + 3 = 13; 13 − 5 = 8.'],
  ['Có 20 quả cam, đã bán 8 quả. Còn lại bao nhiêu quả?','12 quả',['10 quả','11 quả','13 quả'],'20 − 8 = 12 quả cam.']
 ]},
 {title:'LV2 · Nhân chia cơ bản',questions:[
  ['3 × 4 bằng bao nhiêu?','12',['7','9','16'],'3 × 4 là 4 + 4 + 4 = 12.'],
  ['18 : 3 bằng bao nhiêu?','6',['5','7','9'],'3 × 6 = 18 nên 18 : 3 = 6.'],
  ['5 × 6 bằng bao nhiêu?','30',['11','25','35'],'5 nhóm, mỗi nhóm 6 đơn vị có 30 đơn vị.'],
  ['24 : 4 bằng bao nhiêu?','6',['4','5','8'],'4 × 6 = 24 nên 24 : 4 = 6.'],
  ['4 túi, mỗi túi có 5 viên bi. Có tất cả bao nhiêu viên bi?','20 viên',['9 viên','16 viên','25 viên'],'4 × 5 = 20 viên bi.'],
  ['21 chiếc bánh chia đều cho 7 bạn. Mỗi bạn nhận bao nhiêu chiếc?','3 chiếc',['2 chiếc','4 chiếc','7 chiếc'],'21 : 7 = 3 chiếc bánh mỗi bạn.'],
  ['7 × 2 bằng bao nhiêu?','14',['9','12','16'],'7 + 7 = 14.'],
  ['Số còn thiếu trong □ × 3 = 27 là số nào?','9',['6','8','10'],'Lấy 27 chia cho 3 được 9.'],
  ['36 : 6 bằng bao nhiêu?','6',['4','5','7'],'6 × 6 = 36 nên 36 : 6 = 6.'],
  ['2 × 5 + 3 bằng bao nhiêu?','13',['10','16','20'],'Nhân trước: 2 × 5 = 10; sau đó 10 + 3 = 13.']
 ]},
 {title:'LV3 · Làm quen với phân số',questions:[
  ['Trong phân số 3/5, mẫu số là số nào?','5',['3','8','2'],'Mẫu số nằm dưới dấu gạch phân số, ở đây là 5.'],
  ['Trong phân số 2/7, tử số là số nào?','2',['7','9','5'],'Tử số nằm trên dấu gạch phân số, ở đây là 2.'],
  ['Phân số nào bằng 1/2?','2/4',['1/4','3/4','2/3'],'Nhân cả tử và mẫu của 1/2 với 2 được 2/4.'],
  ['Cắt bánh thành 4 phần bằng nhau, lấy 1 phần. Đã lấy bao nhiêu phần chiếc bánh?','1/4',['1/2','3/4','4/1'],'Lấy 1 trong 4 phần bằng nhau được phân số 1/4.'],
  ['So sánh 3/8 và 5/8: kết luận nào đúng?','3/8 < 5/8',['3/8 > 5/8','3/8 = 5/8','Không thể so sánh'],'Cùng mẫu số 8, tử số 3 nhỏ hơn 5.'],
  ['Rút gọn 4/8 được phân số nào?','1/2',['1/4','2/3','4/4'],'Chia cả tử và mẫu cho 4: 4/8 = 1/2.'],
  ['1/5 + 2/5 bằng bao nhiêu?','3/5',['3/10','2/5','1/5'],'Cộng tử số và giữ mẫu số: (1 + 2)/5 = 3/5.'],
  ['5/6 − 2/6 bằng bao nhiêu?','3/6',['3/0','7/6','2/6'],'Trừ tử số và giữ mẫu số: (5 − 2)/6 = 3/6.'],
  ['Một nửa của 10 là bao nhiêu?','5',['2','4','6'],'Chia 10 thành 2 phần bằng nhau: 10 : 2 = 5.'],
  ['Phân số nào bằng 1?','6/6',['1/6','5/6','6/1'],'Tử số bằng mẫu số khác 0 nên 6/6 = 1.']
 ]},
 {title:'LV4 · Hình học và đo lường',questions:[
  ['Hình tam giác có bao nhiêu cạnh?','3 cạnh',['2 cạnh','4 cạnh','5 cạnh'],'Một hình tam giác có 3 cạnh và 3 đỉnh.'],
  ['Hình vuông cạnh 4 cm có chu vi bao nhiêu?','16 cm',['8 cm','12 cm','20 cm'],'Chu vi hình vuông bằng 4 lần cạnh: 4 × 4 = 16 cm.'],
  ['Hình chữ nhật dài 6 cm, rộng 3 cm có chu vi bao nhiêu?','18 cm',['9 cm','12 cm','24 cm'],'Chu vi là (6 + 3) × 2 = 18 cm.'],
  ['Hình chữ nhật dài 5 cm, rộng 4 cm có diện tích bao nhiêu?','20 cm²',['9 cm²','18 cm²','25 cm²'],'Diện tích bằng chiều dài nhân chiều rộng: 5 × 4 = 20 cm².'],
  ['1 mét bằng bao nhiêu xăng-ti-mét?','100 cm',['10 cm','50 cm','1000 cm'],'Đơn vị độ dài: 1 m = 100 cm.'],
  ['1 giờ có bao nhiêu phút?','60 phút',['30 phút','90 phút','100 phút'],'Theo đơn vị thời gian, 1 giờ = 60 phút.'],
  ['2 kg bằng bao nhiêu gam?','2000 g',['200 g','1000 g','20 g'],'1 kg = 1000 g nên 2 kg = 2000 g.'],
  ['Góc vuông có số đo bao nhiêu độ?','90°',['45°','60°','180°'],'Góc vuông có số đo 90°.'],
  ['Hình vuông cạnh 3 cm có diện tích bao nhiêu?','9 cm²',['6 cm²','12 cm²','3 cm²'],'Diện tích hình vuông là 3 × 3 = 9 cm².'],
  ['15 phút sau 8 giờ 20 phút là lúc nào?','8 giờ 35 phút',['8 giờ 25 phút','8 giờ 30 phút','8 giờ 45 phút'],'20 phút + 15 phút = 35 phút, giờ vẫn là 8.']
 ]},
 {title:'LV5 · Thử thách tổng hợp',questions:[
  ['Một hộp có 6 bút. Ba hộp như thế có tất cả bao nhiêu bút?','18 bút',['9 bút','12 bút','24 bút'],'3 × 6 = 18 bút.'],
  ['Số còn thiếu trong 4, 8, 12, □, 20 là số nào?','16',['14','15','18'],'Mỗi số tăng thêm 4; 12 + 4 = 16.'],
  ['Có 24 học sinh chia đều thành 4 nhóm. Mỗi nhóm có bao nhiêu bạn?','6 bạn',['4 bạn','5 bạn','8 bạn'],'24 : 4 = 6 học sinh mỗi nhóm.'],
  ['Một phần tư của 20 là bao nhiêu?','5',['4','8','10'],'20 : 4 = 5.'],
  ['Hình chữ nhật dài 8 cm, rộng 2 cm có diện tích bao nhiêu?','16 cm²',['10 cm²','20 cm²','24 cm²'],'Diện tích là 8 × 2 = 16 cm².'],
  ['Có 50 000 đồng, mua sách hết 32 000 đồng. Còn lại bao nhiêu tiền?','18 000 đồng',['12 000 đồng','16 000 đồng','22 000 đồng'],'50 000 − 32 000 = 18 000 đồng.'],
  ['3/7 + 2/7 bằng bao nhiêu?','5/7',['5/14','1/7','6/7'],'Cùng mẫu số 7, cộng tử số: 3 + 2 = 5.'],
  ['Một cuộn dây dài 1 m, cắt đi 35 cm. Còn lại bao nhiêu cm?','65 cm',['55 cm','60 cm','75 cm'],'Đổi 1 m = 100 cm; 100 − 35 = 65 cm.'],
  ['Có 4 hàng ghế, mỗi hàng 5 ghế. Bớt đi 3 ghế, còn bao nhiêu ghế?','17 ghế',['12 ghế','18 ghế','23 ghế'],'4 × 5 = 20 ghế; 20 − 3 = 17 ghế.'],
  ['Phân số nào lớn nhất trong các phân số sau?','5/6',['1/6','2/6','4/6'],'Các phân số cùng mẫu số 6; tử số 5 là lớn nhất.']
 ]}
]};

export function questionsFor(lesson){
 return lesson.questions.map(([text,correct,wrong,explanation],index)=>{
  const options=[...wrong];options.splice(index%4,0,correct);
  return {type:'MULTIPLE_CHOICE',text,explanation,options:options.map((text,i)=>({id:String.fromCharCode(97+i),text})),correctOptionId:String.fromCharCode(97+index%4)};
 });
}
