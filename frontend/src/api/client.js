import axios from 'axios';

export const API_BASE = 'http://127.0.0.1:5000/api';

const client = axios.create({ baseURL: API_BASE });

export const checkStatus = () => client.get('/status');
export const analyzeTitle = (title, studentName) =>
  client.post('/analyze', { title, student_name: studentName });
export const getSupervisors = () => client.get('/supervisors');
export const getProjects = () => client.get('/projects');
export const getAnalytics = () => client.get('/analytics');
export const submitProposal = (projectId, supervisorId, file, finalScore, originalityScore, frequencyScore) => {
  const formData = new FormData();
  formData.append('project_id', projectId);
  formData.append('supervisor_id', supervisorId);
  formData.append('file', file);
  if (finalScore !== undefined && finalScore !== null) formData.append('final_score', finalScore);
  if (originalityScore !== undefined && originalityScore !== null) formData.append('originality_score', originalityScore);
  if (frequencyScore !== undefined && frequencyScore !== null) formData.append('frequency_score', frequencyScore);
  return client.post('/match/submit', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};
export const getStudentStatus = (studentName, projectId) =>
  client.get('/student/status', { params: { student_name: studentName, project_id: projectId } });
export const getSupervisorRequests = (svId) => client.get(`/supervisor/${svId}/requests`);
export const getAssignedStudents = (svId) => client.get(`/supervisor/${svId}/assigned`);
export const getSupervisorHistory = (svId) => client.get(`/supervisor/${svId}/history`);
export const updateCapacity = (svId, capacity) =>
  client.put(`/supervisors/${svId}/capacity`, { capacity });
export const respondToRequest = (projectId, supervisorId, action, remarks) =>
  client.post('/match/respond', { project_id: projectId, supervisor_id: supervisorId, action, remarks });
export const registerStudent = (name, studentId, className, password) =>
  client.post('/student/register', { name, student_id: studentId, class: className, password });
export const loginStudent = (studentId, password) =>
  client.post('/student/login', { student_id: studentId, password });
export const loginSupervisor = (supervisorId, password) =>
  client.post('/supervisor/login', { supervisor_id: supervisorId, password });
export const rejectMatch = (projectId, supervisorId, remarks) =>
  client.post('/student/match/reject', { project_id: projectId, supervisor_id: supervisorId, remarks });
export const acceptMatch = (projectId, supervisorId) =>
  client.post('/student/match/accept', { project_id: projectId, supervisor_id: supervisorId });

export default client;
