import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { TodoistApi } from '@doist/todoist-api-typescript'

export function registerApproveSuggestion(server: McpServer, api: TodoistApi) {
    server.tool('todoist_approve_suggestion', 'Approve a task suggestion and convert it to a real task', {
        suggestion_id: {
            type: 'string',
            description: 'ID of the suggestion task to approve'
        }
    }, async (args) => {
        // Get the suggestion task
        const tasks = await api.getTasks()
        const suggestionTask = tasks.find(task => 
            task.id === args.suggestion_id && 
            task.labels?.includes('__suggestion__')
        )

        if (!suggestionTask) {
            throw new Error(`Could not find a suggestion with ID "${args.suggestion_id}"`)
        }

        // Extract original task data from description
        let originalData = null
        if (suggestionTask.description) {
            const metadataMatch = suggestionTask.description.match(/SUGGESTION_METADATA: ({.*?})/)
            if (metadataMatch) {
                try {
                    originalData = JSON.parse(metadataMatch[1])
                } catch (error) {
                    // Fallback to basic data
                }
            }
        }

        // Create the real task with original parameters
        const originalContent = suggestionTask.content.replace('📋 SUGGESTION: ', '')
        const realTaskData: any = {
            content: originalContent
        }

        if (originalData) {
            if (originalData.original_description) realTaskData.description = originalData.original_description
            if (originalData.original_due_string) realTaskData.dueString = originalData.original_due_string
            if (originalData.original_priority) realTaskData.priority = originalData.original_priority
            if (originalData.original_project_id) realTaskData.projectId = originalData.original_project_id
            if (originalData.original_section_id) realTaskData.sectionId = originalData.original_section_id
            if (originalData.original_labels) realTaskData.labels = originalData.original_labels
        }

        const realTask = await api.addTask(realTaskData)

        // Delete the suggestion task
        await api.deleteTask(suggestionTask.id)

        return [{ 
            type: 'text', 
            text: `Suggestion approved and converted to task: "${realTask.content}"` 
        }]
    })
}