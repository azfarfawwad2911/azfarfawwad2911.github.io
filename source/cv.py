from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate,Paragraph,Spacer
from reportlab.lib.styles import getSampleStyleSheet,ParagraphStyle
s=getSampleStyleSheet()
b=ParagraphStyle('b',parent=s['Normal'],fontSize=10.5,leading=14)
h=ParagraphStyle('h',parent=s['Heading2'],fontSize=12.5,spaceBefore=11,spaceAfter=4)
P=lambda t:Paragraph(t,b)
L=lambda t:Paragraph(t,b,bulletText='•')
doc=SimpleDocTemplate('src/assets/cv.pdf',pagesize=A4,leftMargin=54,rightMargin=54,topMargin=48,bottomMargin=48,title='Muhammad Azfar Fawwad, CV',author='Muhammad Azfar Fawwad')
S=[Paragraph('Muhammad Azfar Fawwad',s['Title']),Paragraph('Karachi, Pakistan &nbsp;|&nbsp; azfarfawwad@gmail.com &nbsp;|&nbsp; ORCID 0009-0003-3320-2215 &nbsp;|&nbsp; <link href="https://www.linkedin.com/in/muhammad-azfar-fawwad-75558a231/">LinkedIn</link> &nbsp;|&nbsp; <link href="https://github.com/azfarfawwad2911">GitHub</link>',ParagraphStyle('c',parent=b,alignment=1)),
Paragraph('Objective',h),P('Seeking a funded research Master’s in aerospace engineering or a close field, starting in 2028.'),
Paragraph('Education',h),P('<b>BE Mechanical Engineering</b>, NED University of Engineering and Technology, 2023–2027, graduation expected October 2027. CGPA 3.408/4.00 (through the 7th semester).'),P('<b>Cambridge International A Levels</b>, 2021–2023: Mathematics A*, Physics A, Chemistry A.'),P('<b>Cambridge International O Levels</b>, 2019–2021: A* in Mathematics, Computer Science and English.'),
Paragraph('Preprints',h),P('Fawwad, M. A. (2026). <b>Gurney Flap Lift Increment and Boundary-Layer Scaling: RANS on a NACA 0012 and a Pre-registered Test on a NACA 4412.</b> Zenodo, 30 December 2026. <link href="https://doi.org/10.5281/zenodo.25782467">doi 10.5281/zenodo.25782467</link>'),Spacer(1,6),
P('Fawwad, M. A. (2026). <b>Minimum-Mass Composite Tubular Spar for a Small UAV Wing: Effect of the Twist Limit, Material Scatter and Minimum Ply Thickness.</b> Zenodo, 30 December 2026. <link href="https://doi.org/10.5281/zenodo.25782309">doi 10.5281/zenodo.25782309</link>'),
Paragraph('Final-year project (in progress)',h),P('CFD simulation in Ansys Fluent of phase change material thermal energy storage for industrial boiler waste-heat recovery (team project).'),
Paragraph('Other research',h),P('Contributing to a review paper on the life cycle assessment of lithium-ion electric vehicle batteries (not published).'),
Paragraph('Experience',h),P('<b>Sales Associate</b>, E.E.S.S Solutions, April–May 2024. Handled product enquiries from international clients and coordinated follow-ups.'),P('<b>Private tutor</b> (freelance), Cambridge O and A Levels, June 2022–January 2023. Mathematics, Physics and Computer Science.'),
Paragraph('Skills',h),P('Ansys Fluent and Mechanical, SolidWorks, MATLAB, Minitab (basic), Microsoft Excel, Python (basic), AI prompt engineering, research and technical writing.'),
Paragraph('Courses and languages',h),P('Artificial Intelligence short course, NED University, August–November 2024.'),P('English (proficient), Urdu (native), German (Language I and II at university).')]
doc.build(S)
