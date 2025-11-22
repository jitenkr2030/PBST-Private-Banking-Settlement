package test

import (
	"testing"

	"github.com/gruntwork-io/terratest/modules/terraform"
	"github.com/stretchr/testify/assert"
)

func TestAWSInfrastructure(t *testing.T) {
	t.Parallel()

	terraformOptions := terraform.WithDefaultRetryableErrors(t, &terraform.Options{
		TerraformDir: "../../deployment/aws/terraform",
		Vars: map[string]interface{}{
			"region":      "us-east-1",
			"environment": "test",
		},
		NoColor: true,
	})

	defer terraform.Destroy(t, terraformOptions)

	terraform.InitAndPlan(t, terraformOptions)

	t.Run("TestVPCConfiguration", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify VPC is being created
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_vpc.pbst_vpc")
		
		// Verify CIDR block
		assert.Equal(t, "10.0.0.0/16", 
			terraform.GetPlannedValue(t, planStruct, "aws_vpc.pbst_vpc", "cidr_block"))
	})

	t.Run("TestSubnetConfiguration", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify public subnets
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_subnet.public_subnet[0]")
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_subnet.public_subnet[1]")
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_subnet.public_subnet[2]")
		
		// Verify private subnets
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_subnet.private_subnet[0]")
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_subnet.private_subnet[1]")
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_subnet.private_subnet[2]")
	})

	t.Run("TestRDSConfiguration", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify RDS instance
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_db_instance.pbst_postgres")
		
		// Verify Multi-AZ is enabled
		assert.Equal(t, true,
			terraform.GetPlannedValue(t, planStruct, "aws_db_instance.pbst_postgres", "multi_az"))
		
		// Verify engine version
		assert.Equal(t, "16.1",
			terraform.GetPlannedValue(t, planStruct, "aws_db_instance.pbst_postgres", "engine_version"))
		
		// Verify encryption
		assert.Equal(t, true,
			terraform.GetPlannedValue(t, planStruct, "aws_db_instance.pbst_postgres", "storage_encrypted"))
	})

	t.Run("TestECSConfiguration", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify ECS cluster
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_ecs_cluster.pbst_cluster")
		
		// Verify ECS service
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_ecs_service.backend_service")
		
		// Verify task definition
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_ecs_task_definition.backend_task")
	})

	t.Run("TestElastiCacheConfiguration", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify ElastiCache cluster
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_elasticache_cluster.pbst_redis")
		
		// Verify engine
		assert.Equal(t, "redis",
			terraform.GetPlannedValue(t, planStruct, "aws_elasticache_cluster.pbst_redis", "engine"))
		
		// Verify version
		assert.Equal(t, "7.0",
			terraform.GetPlannedValue(t, planStruct, "aws_elasticache_cluster.pbst_redis", "engine_version"))
	})

	t.Run("TestALBConfiguration", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify ALB
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_lb.pbst_alb")
		
		// Verify ALB is internet-facing
		assert.Equal(t, false,
			terraform.GetPlannedValue(t, planStruct, "aws_lb.pbst_alb", "internal"))
		
		// Verify target group
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_lb_target_group.backend_tg")
	})

	t.Run("TestSecurityGroups", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify ALB security group
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_security_group.alb_sg")
		
		// Verify ECS security group
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_security_group.ecs_sg")
		
		// Verify RDS security group
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_security_group.rds_sg")
	})

	t.Run("TestAutoScaling", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify auto scaling target
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_appautoscaling_target.ecs_target")
		
		// Verify scaling policies
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_appautoscaling_policy.ecs_scale_up")
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_appautoscaling_policy.ecs_scale_down")
	})

	t.Run("TestCloudWatchMonitoring", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify CloudWatch log groups
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_cloudwatch_log_group.ecs_logs")
		
		// Verify CloudWatch alarms
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_cloudwatch_metric_alarm.cpu_high")
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_cloudwatch_metric_alarm.memory_high")
	})

	t.Run("TestS3Bucket", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify S3 bucket
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_s3_bucket.pbst_storage")
		
		// Verify versioning
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_s3_bucket_versioning.pbst_storage_versioning")
		
		// Verify encryption
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_s3_bucket_server_side_encryption_configuration.pbst_storage_encryption")
	})

	t.Run("TestOutputValues", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify important outputs are defined
		outputs := terraform.OutputAll(t, planStruct)
		
		assert.Contains(t, outputs, "alb_dns_name")
		assert.Contains(t, outputs, "rds_endpoint")
		assert.Contains(t, outputs, "redis_endpoint")
	})
}

func TestAWSSecurityCompliance(t *testing.T) {
	t.Parallel()

	terraformOptions := terraform.WithDefaultRetryableErrors(t, &terraform.Options{
		TerraformDir: "../../deployment/aws/terraform",
		Vars: map[string]interface{}{
			"region":      "us-east-1",
			"environment": "test",
		},
		NoColor: true,
	})

	planStruct := terraform.InitAndPlan(t, terraformOptions)

	t.Run("TestEncryptionAtRest", func(t *testing.T) {
		// Verify RDS encryption
		assert.Equal(t, true,
			terraform.GetPlannedValue(t, planStruct, "aws_db_instance.pbst_postgres", "storage_encrypted"))
		
		// Verify S3 encryption
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, 
			"aws_s3_bucket_server_side_encryption_configuration.pbst_storage_encryption")
	})

	t.Run("TestBackupConfiguration", func(t *testing.T) {
		// Verify RDS automated backups
		backupRetention := terraform.GetPlannedValue(t, planStruct, 
			"aws_db_instance.pbst_postgres", "backup_retention_period")
		assert.True(t, backupRetention.(int) >= 7, "Backup retention should be at least 7 days")
	})

	t.Run("TestHighAvailability", func(t *testing.T) {
		// Verify Multi-AZ deployment
		assert.Equal(t, true,
			terraform.GetPlannedValue(t, planStruct, "aws_db_instance.pbst_postgres", "multi_az"))
		
		// Verify multiple availability zones
		// Check subnets span multiple AZs
	})

	t.Run("TestNetworkSecurity", func(t *testing.T) {
		// Verify private subnets for database
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_subnet.private_subnet[0]")
		
		// Verify NAT gateways for private subnet internet access
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "aws_nat_gateway.pbst_nat")
	})
}

func TestAWSDisasterRecovery(t *testing.T) {
	t.Parallel()

	terraformOptions := terraform.WithDefaultRetryableErrors(t, &terraform.Options{
		TerraformDir: "../../deployment/aws/terraform",
		Vars: map[string]interface{}{
			"region":      "us-east-1",
			"environment": "test",
		},
		NoColor: true,
	})

	planStruct := terraform.InitAndPlan(t, terraformOptions)

	t.Run("TestAutomatedBackups", func(t *testing.T) {
		// Verify automated backups are enabled
		backupWindow := terraform.GetPlannedValue(t, planStruct,
			"aws_db_instance.pbst_postgres", "backup_window")
		assert.NotEmpty(t, backupWindow)
	})

	t.Run("TestSnapshotRetention", func(t *testing.T) {
		// Verify snapshot retention
		retentionPeriod := terraform.GetPlannedValue(t, planStruct,
			"aws_db_instance.pbst_postgres", "backup_retention_period")
		assert.True(t, retentionPeriod.(int) >= 7)
	})
}
