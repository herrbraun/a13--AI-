--
-- PostgreSQL database dump
--

\restrict HcMNVzzl2X9AvHrNrmAb6cx4eji01DqUhtRat0cTJmOnICmoC469WHDJB9YaAPZ

-- Dumped from database version 18.3
-- Dumped by pg_dump version 18.3

-- Started on 2026-03-28 16:25:33

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 220 (class 1259 OID 16412)
-- Name: job_relations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TYPE public.relation_type_enum AS ENUM ('VERTICAL', 'HORIZONTAL');

CREATE TABLE public.job_relations (
    id integer NOT NULL,
    source_id integer NOT NULL,
    target_id integer NOT NULL,
    relation_type public.relation_type_enum NOT NULL,
    suggestions text,
    CONSTRAINT job_relations_check CHECK ((source_id <> target_id))
);


ALTER TABLE public.job_relations OWNER TO postgres;

--
-- TOC entry 219 (class 1259 OID 16411)
-- Name: job_relations_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.job_relations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.job_relations_id_seq OWNER TO postgres;

--
-- TOC entry 5025 (class 0 OID 0)
-- Dependencies: 219
-- Name: job_relations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.job_relations_id_seq OWNED BY public.job_relations.id;


--
-- TOC entry 4865 (class 2604 OID 16415)
-- Name: job_relations id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_relations ALTER COLUMN id SET DEFAULT nextval('public.job_relations_id_seq'::regclass);


--
-- TOC entry 5019 (class 0 OID 16412)
-- Dependencies: 220
-- Data for Name: job_relations; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.job_relations VALUES (1, 3, 50, 'VERTICAL', '从C/C++开发工程师晋升为项目经理，需提升项目管理和团队协调能力。');
INSERT INTO public.job_relations VALUES (2, 4, 50, 'VERTICAL', 'Java开发工程师可向项目经理发展，学习敏捷管理、需求分析及项目全流程把控。');
INSERT INTO public.job_relations VALUES (3, 9, 50, 'VERTICAL', '前端开发积累经验后转向项目管理，需补充分布式架构和团队协作知识。');
INSERT INTO public.job_relations VALUES (4, 25, 43, 'VERTICAL', '测试工程师晋升为软件测试工程师，拓展自动化测试和性能测试技能。');
INSERT INTO public.job_relations VALUES (5, 43, 41, 'VERTICAL', '软件测试工程师晋升为质量管理/测试岗，深入学习质量体系和测试策略。');
INSERT INTO public.job_relations VALUES (6, 32, 41, 'VERTICAL', '硬件测试工程师向质量管理方向发展，掌握ISO9001、六西格玛等工具。');
INSERT INTO public.job_relations VALUES (7, 15, 50, 'VERTICAL', '实施工程师晋升为项目经理，强化项目规划、风险控制和客户管理。');
INSERT INTO public.job_relations VALUES (8, 51, 50, 'VERTICAL', '风电工程师积累现场管理经验后向新能源项目经理发展。');
INSERT INTO public.job_relations VALUES (9, 31, 17, 'VERTICAL', '专利代理人通过法考后晋升为律师，加强诉讼实务和合同审查。');
INSERT INTO public.job_relations VALUES (10, 24, 17, 'VERTICAL', '法务专员考取律师资格证后晋升为律师，积累案件代理经验。');
INSERT INTO public.job_relations VALUES (11, 18, 17, 'VERTICAL', '律师助理通过法考后晋升为执业律师，独立承办案件并提升谈判技巧。');
INSERT INTO public.job_relations VALUES (12, 5, 50, 'VERTICAL', '产品专员/助理晋升为项目经理，加强需求管理、版本规划和跨部门推动力。');
INSERT INTO public.job_relations VALUES (13, 44, 50, 'VERTICAL', '运营助理晋升为项目经理，积累数据分析、活动策划与资源整合能力。');
INSERT INTO public.job_relations VALUES (14, 27, 50, 'VERTICAL', '游戏运营积累用户运营与商业化经验后晋升为项目经理。');
INSERT INTO public.job_relations VALUES (15, 1, 2, 'VERTICAL', 'APP推广晋升为BD经理，拓展商务谈判、渠道合作和资源整合能力。');
INSERT INTO public.job_relations VALUES (16, 26, 27, 'VERTICAL', '游戏推广晋升为游戏运营，强化数据分析、活动设计和用户留存优化。');
INSERT INTO public.job_relations VALUES (17, 36, 47, 'VERTICAL', '统计员晋升为销售运营，深入业务数据分析、流程优化和CRM系统管理。');
INSERT INTO public.job_relations VALUES (18, 47, 50, 'VERTICAL', '销售运营晋升为项目经理，提升项目统筹、跨部门协作和战略落地能力。');
INSERT INTO public.job_relations VALUES (19, 12, 2, 'VERTICAL', '商务专员晋升为BD经理，增强商务谈判、大客户开拓和战略合作能力。');
INSERT INTO public.job_relations VALUES (20, 45, 46, 'VERTICAL', '销售助理晋升为销售工程师，补充技术产品知识，提升方案讲解能力。');
INSERT INTO public.job_relations VALUES (21, 46, 14, 'VERTICAL', '销售工程师晋升为大客户代表，强化大客户关系维护和复杂销售技巧。');
INSERT INTO public.job_relations VALUES (22, 16, 14, 'VERTICAL', '广告销售晋升为大客户代表，深耕高价值客户，掌握全案营销能力。');
INSERT INTO public.job_relations VALUES (23, 30, 16, 'VERTICAL', '电话销售晋升为广告销售，提升媒体方案策划和客户谈判能力。');
INSERT INTO public.job_relations VALUES (24, 38, 16, 'VERTICAL', '网络销售晋升为广告销售，掌握媒体投放策略和广告方案设计。');
INSERT INTO public.job_relations VALUES (25, 49, 50, 'VERTICAL', '项目招投标晋升为项目经理，强化项目全流程管理、成本控制和团队协作。');
INSERT INTO public.job_relations VALUES (26, 48, 50, 'VERTICAL', '项目专员晋升为项目经理，掌握计划制定、风险管理和干系人沟通。');
INSERT INTO public.job_relations VALUES (27, 11, 20, 'VERTICAL', '售后客服晋升为技术支持工程师，学习产品技术知识，提升故障排查能力。');
INSERT INTO public.job_relations VALUES (28, 29, 11, 'VERTICAL', '电话客服晋升为售后客服，提升问题处理深度和客户满意度管理能力。');
INSERT INTO public.job_relations VALUES (29, 37, 11, 'VERTICAL', '网络客服晋升为售后客服，加强复杂问题处理和投诉解决能力。');
INSERT INTO public.job_relations VALUES (30, 40, 41, 'VERTICAL', '质检员晋升为质量管理/测试，掌握质量工具、统计分析和改进方法。');
INSERT INTO public.job_relations VALUES (31, 41, 50, 'VERTICAL', '质量管理/测试晋升为项目经理，拓展项目统筹、质量体系建设和团队管理。');
INSERT INTO public.job_relations VALUES (32, 21, 28, 'VERTICAL', '招聘专员晋升为猎头顾问，强化人才寻访、客户开发和高端职位匹配。');
INSERT INTO public.job_relations VALUES (33, 7, 14, 'VERTICAL', '储备经理人晋升为大客户代表，深耕客户关系、业绩达成和团队协作。');
INSERT INTO public.job_relations VALUES (34, 7, 2, 'VERTICAL', '储备经理人可向BD经理发展，强化商务开拓和战略合作能力。');
INSERT INTO public.job_relations VALUES (35, 10, 50, 'VERTICAL', '咨询顾问晋升为项目经理，强化项目交付、客户管理和团队领导力。');
INSERT INTO public.job_relations VALUES (36, 19, 50, 'VERTICAL', '总助晋升为项目经理，提升战略落地、跨部门协调和危机处理能力。');
INSERT INTO public.job_relations VALUES (37, 6, 50, 'VERTICAL', '储备干部晋升为项目经理，在轮岗中积累多业务视角和团队管理实践。');
INSERT INTO public.job_relations VALUES (38, 35, 50, 'VERTICAL', '管培生晋升为项目经理，通过轮岗掌握核心业务流程和领导力。');
INSERT INTO public.job_relations VALUES (39, 3, 4, 'HORIZONTAL', 'C/C++开发者横向转入Java开发，学习企业级框架和微服务架构。');
INSERT INTO public.job_relations VALUES (40, 4, 3, 'HORIZONTAL', 'Java开发者横向转入C/C++，深入系统底层、性能优化和嵌入式领域。');
INSERT INTO public.job_relations VALUES (41, 3, 9, 'HORIZONTAL', 'C/C++开发者横向转岗前端开发，掌握Web技术，发挥逻辑思维优势。');
INSERT INTO public.job_relations VALUES (42, 9, 3, 'HORIZONTAL', '前端开发者横向转入C/C++，学习系统级编程，拓宽技术视野。');
INSERT INTO public.job_relations VALUES (43, 3, 51, 'HORIZONTAL', 'C/C++开发横向转岗风电工程师，发挥嵌入式与系统编程优势，学习新能源设备控制软件。');
INSERT INTO public.job_relations VALUES (44, 4, 51, 'HORIZONTAL', 'Java开发横向转岗风电工程师，借助后端系统开发经验参与风电监控平台建设。');
INSERT INTO public.job_relations VALUES (45, 9, 51, 'HORIZONTAL', '前端开发横向转岗风电工程师，利用可视化技术开发风电运维管理界面。');
INSERT INTO public.job_relations VALUES (46, 25, 20, 'HORIZONTAL', '测试工程师横向转为技术支持，积累客户沟通和问题定位经验。');
INSERT INTO public.job_relations VALUES (47, 20, 25, 'HORIZONTAL', '技术支持工程师横向转岗测试工程师，强化质量意识和测试方法论。');
INSERT INTO public.job_relations VALUES (48, 25, 32, 'HORIZONTAL', '测试工程师横向转岗硬件测试，学习硬件测试工具与流程，拓展测试广度。');
INSERT INTO public.job_relations VALUES (49, 43, 32, 'HORIZONTAL', '软件测试工程师横向转岗硬件测试，掌握软硬结合测试方法。');
INSERT INTO public.job_relations VALUES (50, 15, 20, 'HORIZONTAL', '实施工程师横向转岗技术支持，专注于远程问题解决与客户培训。');
INSERT INTO public.job_relations VALUES (51, 20, 15, 'HORIZONTAL', '技术支持工程师横向转岗实施工程师，积累现场部署与客户培训经验。');
INSERT INTO public.job_relations VALUES (52, 15, 25, 'HORIZONTAL', '实施工程师横向转岗测试工程师，强化质量意识，从现场反馈反哺测试用例设计。');
INSERT INTO public.job_relations VALUES (53, 32, 51, 'HORIZONTAL', '硬件测试工程师横向转入风电工程师，学习新能源设备测试与维护。');
INSERT INTO public.job_relations VALUES (54, 51, 32, 'HORIZONTAL', '风电工程师横向转岗硬件测试，发挥电气知识，参与电子产品测试。');
INSERT INTO public.job_relations VALUES (55, 34, 3, 'HORIZONTAL', '科研人员横向转岗C/C++开发，将算法研究成果工程化落地。');
INSERT INTO public.job_relations VALUES (56, 34, 4, 'HORIZONTAL', '科研人员横向转岗Java开发，学习大型软件工程实践。');
INSERT INTO public.job_relations VALUES (57, 34, 9, 'HORIZONTAL', '科研人员横向转岗前端开发，将研究成果转化为Web可视化工具。');
INSERT INTO public.job_relations VALUES (58, 34, 25, 'HORIZONTAL', '科研人员横向转岗测试工程师，利用严谨的实验设计方法构建自动化测试体系。');
INSERT INTO public.job_relations VALUES (59, 1, 26, 'HORIZONTAL', 'APP推广横向转岗游戏推广，学习游戏行业投放策略与用户获取方法。');
INSERT INTO public.job_relations VALUES (60, 26, 1, 'HORIZONTAL', '游戏推广横向转岗APP推广，学习工具类产品增长方法。');
INSERT INTO public.job_relations VALUES (61, 1, 27, 'HORIZONTAL', 'APP推广横向转岗游戏运营，发挥用户增长与数据驱动能力。');
INSERT INTO public.job_relations VALUES (62, 27, 1, 'HORIZONTAL', '游戏运营横向转岗APP推广，发挥数据驱动与活动策划优势。');
INSERT INTO public.job_relations VALUES (63, 1, 44, 'HORIZONTAL', 'APP推广横向转岗运营助理，夯实基础运营技能，向全栈运营发展。');
INSERT INTO public.job_relations VALUES (64, 44, 33, 'HORIZONTAL', '运营助理横向转岗社区运营，提升用户互动、内容策划和社群管理技能。');
INSERT INTO public.job_relations VALUES (65, 33, 44, 'HORIZONTAL', '社区运营横向转岗运营助理，夯实基础运营流程与数据分析。');
INSERT INTO public.job_relations VALUES (66, 33, 27, 'HORIZONTAL', '社区运营横向转岗游戏运营，学习活动运营、用户付费转化和数据分析。');
INSERT INTO public.job_relations VALUES (67, 26, 44, 'HORIZONTAL', '游戏推广横向转岗运营助理，学习用户增长与活动执行的全链路运营。');
INSERT INTO public.job_relations VALUES (68, 27, 44, 'HORIZONTAL', '游戏运营横向转岗运营助理，将精细化运营能力迁移至其他业务线。');
INSERT INTO public.job_relations VALUES (69, 33, 1, 'HORIZONTAL', '社区运营横向转岗APP推广，发挥用户洞察优势，拓展渠道获客技能。');
INSERT INTO public.job_relations VALUES (70, 44, 1, 'HORIZONTAL', '运营助理横向转岗APP推广，学习数据驱动的用户增长策略。');
INSERT INTO public.job_relations VALUES (71, 8, 24, 'HORIZONTAL', '内容审核横向转岗法务专员，学习合规风控知识，提升规则理解与文书能力。');
INSERT INTO public.job_relations VALUES (72, 8, 33, 'HORIZONTAL', '内容审核横向转岗社区运营，发挥内容敏感度，学习用户互动与社群建设。');
INSERT INTO public.job_relations VALUES (73, 8, 40, 'HORIZONTAL', '内容审核横向转岗质检员，将规则执行经验应用于产品质量检验。');
INSERT INTO public.job_relations VALUES (74, 8, 41, 'HORIZONTAL', '内容审核横向转岗质量管理/测试，学习质量体系与改进方法。');
INSERT INTO public.job_relations VALUES (75, 36, 44, 'HORIZONTAL', '统计员横向转岗运营助理，将数据处理能力用于业务指标监控。');
INSERT INTO public.job_relations VALUES (76, 36, 33, 'HORIZONTAL', '统计员横向转岗社区运营，将数据能力用于用户行为分析。');
INSERT INTO public.job_relations VALUES (77, 36, 1, 'HORIZONTAL', '统计员横向转岗APP推广，发挥数据分析优势优化投放策略。');
INSERT INTO public.job_relations VALUES (78, 36, 27, 'HORIZONTAL', '统计员横向转岗游戏运营，利用数据能力驱动用户增长与留存。');
INSERT INTO public.job_relations VALUES (79, 12, 45, 'HORIZONTAL', '商务专员横向转岗销售助理，熟悉销售流程、订单管理与客户沟通。');
INSERT INTO public.job_relations VALUES (80, 45, 12, 'HORIZONTAL', '销售助理横向转岗商务专员，学习招投标、合同管理等商务流程。');
INSERT INTO public.job_relations VALUES (81, 12, 48, 'HORIZONTAL', '商务专员横向转岗项目专员，学习项目管理流程，提升合同执行能力。');
INSERT INTO public.job_relations VALUES (82, 45, 48, 'HORIZONTAL', '销售助理横向转岗项目专员，借助订单协调经验参与项目执行。');
INSERT INTO public.job_relations VALUES (83, 46, 2, 'HORIZONTAL', '销售工程师横向转岗BD经理，发挥技术与商务双重优势，拓展战略合作。');
INSERT INTO public.job_relations VALUES (84, 14, 46, 'HORIZONTAL', '大客户代表横向转岗销售工程师，深入技术型销售，提升方案讲解能力。');
INSERT INTO public.job_relations VALUES (85, 2, 14, 'HORIZONTAL', 'BD经理横向转岗大客户代表，深化现有客户价值，提升销售闭环能力。');
INSERT INTO public.job_relations VALUES (86, 30, 38, 'HORIZONTAL', '电话销售横向转岗网络销售，掌握在线营销工具与多渠道获客。');
INSERT INTO public.job_relations VALUES (87, 38, 30, 'HORIZONTAL', '网络销售横向转岗电话销售，锻炼语音沟通与快速成交技巧。');
INSERT INTO public.job_relations VALUES (88, 16, 2, 'HORIZONTAL', '广告销售横向转岗BD经理，拓展商务合作与资源整合。');
INSERT INTO public.job_relations VALUES (89, 49, 12, 'HORIZONTAL', '项目招投标横向转岗商务专员，熟悉商务流程、合同管理和客户对接。');
INSERT INTO public.job_relations VALUES (90, 49, 48, 'HORIZONTAL', '项目招投标横向转岗项目专员，熟悉项目执行流程，发挥标书编制优势。');
INSERT INTO public.job_relations VALUES (91, 48, 49, 'HORIZONTAL', '项目专员横向转岗项目招投标，深入学习标书编制、投标策略和法规要求。');
INSERT INTO public.job_relations VALUES (92, 11, 13, 'HORIZONTAL', '售后客服横向转岗培训师，总结服务案例，开发客服培训课程。');
INSERT INTO public.job_relations VALUES (93, 11, 37, 'HORIZONTAL', '售后客服横向转岗网络客服，适应多渠道服务场景。');
INSERT INTO public.job_relations VALUES (94, 11, 29, 'HORIZONTAL', '售后客服横向转岗电话客服，锻炼语音沟通与快速响应能力。');
INSERT INTO public.job_relations VALUES (95, 29, 37, 'HORIZONTAL', '电话客服横向转岗网络客服，熟悉在线沟通工具和多任务处理。');
INSERT INTO public.job_relations VALUES (96, 37, 29, 'HORIZONTAL', '网络客服横向转岗电话客服，提升语音服务与压力应对能力。');
INSERT INTO public.job_relations VALUES (97, 29, 13, 'HORIZONTAL', '电话客服横向转岗培训师，总结服务案例，开发客服培训课程。');
INSERT INTO public.job_relations VALUES (98, 37, 13, 'HORIZONTAL', '网络客服横向转岗培训师，利用在线服务经验设计线上客服培训内容。');
INSERT INTO public.job_relations VALUES (99, 23, 42, 'HORIZONTAL', '档案管理横向转岗资料管理，学习文档分类、电子化归档和保密规范。');
INSERT INTO public.job_relations VALUES (100, 42, 23, 'HORIZONTAL', '资料管理横向转岗档案管理，深入档案编目、库房管理和检索优化。');
INSERT INTO public.job_relations VALUES (101, 23, 40, 'HORIZONTAL', '档案管理横向转岗质检员，学习质量检查与流程规范。');
INSERT INTO public.job_relations VALUES (102, 42, 40, 'HORIZONTAL', '资料管理横向转岗质检员，发挥细致与规范性优势。');
INSERT INTO public.job_relations VALUES (103, 40, 23, 'HORIZONTAL', '质检员横向转岗档案管理，强化文档整理与合规意识。');
INSERT INTO public.job_relations VALUES (104, 40, 42, 'HORIZONTAL', '质检员横向转岗资料管理，提升文档整理与保密意识。');
INSERT INTO public.job_relations VALUES (105, 21, 13, 'HORIZONTAL', '招聘专员横向转岗培训师，发挥沟通与人才识别优势，开发招聘类课程。');
INSERT INTO public.job_relations VALUES (106, 28, 21, 'HORIZONTAL', '猎头顾问横向转岗招聘专员，沉淀内部招聘流程与HR体系。');
INSERT INTO public.job_relations VALUES (107, 28, 2, 'HORIZONTAL', '猎头顾问横向转岗BD经理，发挥客户开拓和商务谈判优势。');
INSERT INTO public.job_relations VALUES (108, 28, 46, 'HORIZONTAL', '猎头顾问横向转岗销售工程师，利用人才寻访经验转型技术型销售。');
INSERT INTO public.job_relations VALUES (109, 13, 10, 'HORIZONTAL', '培训师横向转岗咨询顾问，提升方案撰写、行业洞察和客户咨询能力。');
INSERT INTO public.job_relations VALUES (110, 10, 13, 'HORIZONTAL', '咨询顾问横向转岗培训师，发挥知识提炼和授课感染力。');
INSERT INTO public.job_relations VALUES (111, 13, 2, 'HORIZONTAL', '培训师横向转岗BD经理，发挥表达与沟通能力，拓展商务合作。');
INSERT INTO public.job_relations VALUES (112, 10, 2, 'HORIZONTAL', '咨询顾问横向转岗BD经理，发挥方案策划与客户管理优势。');
INSERT INTO public.job_relations VALUES (113, 19, 2, 'HORIZONTAL', '总助横向转岗BD经理，利用高层协调能力拓展商务资源。');
INSERT INTO public.job_relations VALUES (114, 6, 2, 'HORIZONTAL', '储备干部横向转岗BD经理，在轮岗中积累业务拓展经验。');
INSERT INTO public.job_relations VALUES (115, 35, 2, 'HORIZONTAL', '管培生横向转岗BD经理，快速学习商务谈判与资源整合。');
INSERT INTO public.job_relations VALUES (116, 22, 39, 'HORIZONTAL', '日语翻译横向转岗英语翻译，拓宽语言能力与跨文化沟通场景。');
INSERT INTO public.job_relations VALUES (117, 39, 22, 'HORIZONTAL', '英语翻译横向转岗日语翻译，补充第二外语及对应文化知识。');
INSERT INTO public.job_relations VALUES (118, 22, 46, 'HORIZONTAL', '日语翻译横向转岗销售工程师，利用语言优势开拓日资企业技术型销售。');
INSERT INTO public.job_relations VALUES (119, 39, 46, 'HORIZONTAL', '英语翻译横向转岗销售工程师，服务国际客户的技术销售岗位。');
INSERT INTO public.job_relations VALUES (120, 22, 2, 'HORIZONTAL', '日语翻译横向转岗BD经理，发挥语言优势开拓海外业务。');
INSERT INTO public.job_relations VALUES (121, 39, 2, 'HORIZONTAL', '英语翻译横向转岗BD经理，利用语言能力对接国际客户。');
INSERT INTO public.job_relations VALUES (122, 31, 24, 'HORIZONTAL', '专利代理人横向转岗法务专员，学习企业合规、合同审核等通用法务工作。');
INSERT INTO public.job_relations VALUES (123, 24, 31, 'HORIZONTAL', '法务专员横向转岗专利代理人，学习专利撰写与申请流程。');
INSERT INTO public.job_relations VALUES (124, 31, 46, 'HORIZONTAL', '专利代理人横向转岗销售工程师，发挥技术理解力，参与知识产权相关产品销售。');
INSERT INTO public.job_relations VALUES (125, 17, 31, 'HORIZONTAL', '律师横向转岗专利代理人，利用法律知识拓展知识产权代理业务。');
INSERT INTO public.job_relations VALUES (126, 18, 31, 'HORIZONTAL', '律师助理横向转岗专利代理人，借助法律基础转型知识产权方向。');
INSERT INTO public.job_relations VALUES (127, 8, 21, 'HORIZONTAL', '内容审核横向转岗招聘专员，发挥规则判断与沟通能力参与简历筛选。');
INSERT INTO public.job_relations VALUES (128, 40, 21, 'HORIZONTAL', '质检员横向转岗招聘专员，利用细致与评估能力协助人才甄选。');
INSERT INTO public.job_relations VALUES (129, 23, 21, 'HORIZONTAL', '档案管理横向转岗招聘专员，借助条理性和保密意识参与招聘文档管理。');
INSERT INTO public.job_relations VALUES (130, 42, 21, 'HORIZONTAL', '资料管理横向转岗招聘专员，发挥文档整理能力支持招聘流程。');
INSERT INTO public.job_relations VALUES (131, 36, 21, 'HORIZONTAL', '统计员横向转岗招聘专员，利用数据分析能力优化招聘渠道与效果。');
INSERT INTO public.job_relations VALUES (132, 49, 15, 'HORIZONTAL', '项目招投标横向转岗实施工程师，利用标书编制经验参与项目现场实施。');
INSERT INTO public.job_relations VALUES (133, 48, 15, 'HORIZONTAL', '项目专员横向转岗实施工程师，学习现场部署与客户培训。');
INSERT INTO public.job_relations VALUES (134, 50, 15, 'HORIZONTAL', '项目经理横向转岗实施工程师，深入一线积累交付经验，提升管理落地能力。');
INSERT INTO public.job_relations VALUES (135, 14, 48, 'HORIZONTAL', '大客户代表横向转岗项目专员，深化客户需求理解，推动项目落地。');
INSERT INTO public.job_relations VALUES (136, 2, 48, 'HORIZONTAL', 'BD经理横向转岗项目专员，借助商务资源拓展项目合作与执行。');


--
-- TOC entry 5026 (class 0 OID 0)
-- Dependencies: 219
-- Name: job_relations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--



--
-- TOC entry 4868 (class 2606 OID 16424)
-- Name: job_relations job_relations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_relations
    ADD CONSTRAINT job_relations_pkey PRIMARY KEY (id);


--
-- TOC entry 4870 (class 2606 OID 16489)
-- Name: job_relations unique_relation; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.job_relations
    ADD CONSTRAINT unique_relation UNIQUE (source_id, target_id);


-- Completed on 2026-03-28 16:25:33

--
-- PostgreSQL database dump complete
--

\unrestrict HcMNVzzl2X9AvHrNrmAb6cx4eji01DqUhtRat0cTJmOnICmoC469WHDJB9YaAPZ

