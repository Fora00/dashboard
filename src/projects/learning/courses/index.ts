import type { Course } from '../engine/types'
import { backendInterviewLab } from './backend-interview-lab'
import { pythonPath } from './python-path'
import { databasesPath } from './databases-path'
import { apiPath } from './api-path'
import { disegno } from './disegno'
import { spagnolo } from './spagnolo'
import { francese } from './francese'
import { tedesco } from './tedesco'
import { russo } from './russo'
import { arabo } from './arabo'

// A new course = one data file in this folder + one line here.
export const courses: Course[] = [
  backendInterviewLab,
  pythonPath,
  databasesPath,
  apiPath,
  disegno,
  spagnolo,
  francese,
  tedesco,
  russo,
  arabo,
]

export const courseById = (id: string): Course | undefined => courses.find((c) => c.id === id)
