
import React, { useState } from 'react'
import Login from '../shared/components/login'
import { apilogin } from '../shared/services/apiauth/apiauth'
import { settoken } from '../shared/services/Token/token'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'

export default function LoginPage() {

  const [formData, setFormData] = useState({})
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      // Login API call
      const res = await apilogin(formData)

      // Debugging
      console.log('Login response:', res)
      console.log('Response data:', res?.data)

      // Handle API response
      const response = res?.data ?? res

      console.log('Actual response:', response)

      // Check login success
      if (
        response?.message === 'Login successful' &&
        response?.user?.token
      ) {

        // Save JWT token
        settoken(response.user.token)

        // Success message
        toast.success('Logged in!')

        // Navigate based on user role
        navigate(response.user.HomePath || '/dashboard')

      } else {

        // Login failed
        console.log('Login failed response:', response)

        toast.error(
          response?.message || 'Invalid email or password'
        )
      }

    } catch (error) {

      console.error('Login error:', error)

      console.error(
        'Error response:',
        error?.response?.data
      )

      toast.error(
        error?.response?.data?.message ||
        'Login failed. Please try again.'
      )
    }
  }

  return (
    <>
      <Login
        handleSubmit={handleSubmit}
        formData={formData}
        setFormData={setFormData}
        handleChange={handleChange}
      />
    </>
  )
}
