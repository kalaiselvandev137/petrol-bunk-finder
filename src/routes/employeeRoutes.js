
import express from 'express'
import multer from 'multer'
import { deleteEmployee, getallEmployees, getemployee,getProfile, saveEmployee, updateEmployee,updateProfile } from '../controllers/employeeController.js'
import permit from '../middleware/permit.js'
const storage = multer.memoryStorage()
const upload = multer({ storage })
const employeesRouter = express.Router()
const employeeUploads = upload.fields([
  { name: 'Image', maxCount: 1 },
  { name: 'face_verify_reference_image', maxCount: 1 },
])
employeesRouter.get('/apigetallemployees', permit('employees', 'view'), getallEmployees)
employeesRouter.get('/apigetemployee',getemployee)
employeesRouter.post('/apisaveemployee', permit('employees', 'create'), employeeUploads, saveEmployee)
employeesRouter.put('/apiupdateemployee', permit('employees', 'edit'), employeeUploads, updateEmployee)
employeesRouter.delete('/apideleteemployee', permit('employees', 'delete'), deleteEmployee)
employeesRouter.get('/apigetprofile', permit(), getProfile)
employeesRouter.put('/apiupdateprofile', permit(), employeeUploads, updateProfile)
export default employeesRouter
